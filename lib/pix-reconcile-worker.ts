import { getPayment } from "./asaas";
import { db, type Order } from "./db";
import { applyAsaasPix, PIX_PAYMENT_ID } from "./verified-pix";

const GLOBAL_INTERVAL = 30_000;
const ORDER_INTERVAL = 120_000;
const RECOVERY_WINDOW = 48 * 60 * 60 * 1000;

type Candidate = Pick<Order, "id" | "asaas_payment_id" | "valor_centavos">;

function claim(now: number, since: number): Candidate | undefined {
  db.exec(`
    CREATE TABLE IF NOT EXISTS pix_reconcile_global (
      singleton INTEGER PRIMARY KEY CHECK(singleton = 1), next_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pix_reconcile_checks (
      order_id TEXT PRIMARY KEY, next_at INTEGER NOT NULL
    );
  `);
  return db.transaction(() => {
    const gate = db.prepare("SELECT next_at FROM pix_reconcile_global WHERE singleton=1")
      .get() as { next_at: number } | undefined;
    if (gate && gate.next_at > now) return undefined;
    const item = db.prepare(`
      SELECT o.id, o.asaas_payment_id, o.valor_centavos
        FROM orders o LEFT JOIN pix_reconcile_checks c ON c.order_id=o.id
       WHERE o.status IN ('aguardando_pagamento','expirado')
         AND o.asaas_payment_id IS NOT NULL
         AND o.created_at >= ? AND o.created_at <= ?
         AND COALESCE(c.next_at,0) <= ?
       ORDER BY COALESCE(c.next_at,0), o.created_at, o.id LIMIT 1
    `).get(new Date(Math.max(since, now - RECOVERY_WINDOW)).toISOString(),
      new Date(now).toISOString(), now) as Candidate | undefined;
    if (!item) return undefined;
    db.prepare(`INSERT INTO pix_reconcile_checks VALUES (?,?)
      ON CONFLICT(order_id) DO UPDATE SET next_at=excluded.next_at`).run(item.id, now + ORDER_INTERVAL);
    db.prepare(`INSERT INTO pix_reconcile_global VALUES (1,?)
      ON CONFLICT(singleton) DO UPDATE SET next_at=excluded.next_at`).run(now + GLOBAL_INTERVAL);
    return item;
  }).immediate();
}

/** Transitional fallback for recent orders, never a new charge or a replay. */
export async function reconcileOnePix(now = Date.now()) {
  if (process.env.PIX_RECONCILE_ENABLED !== "true" || !process.env.DATA_DIR?.trim() ||
      !process.env.ASAAS_API_KEY?.trim() || !["sandbox","production"].includes(process.env.ASAAS_ENV ?? "")) return;
  const raw = process.env.PIX_RECONCILE_SINCE;
  if (!raw || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(raw)) return;
  const since = Date.parse(raw);
  if (!Number.isFinite(since) || since > now) return;
  const order = claim(now, since);
  if (!order?.asaas_payment_id || !PIX_PAYMENT_ID.test(order.asaas_payment_id)) return;
  let payment;
  try { payment = await getPayment(order.asaas_payment_id); }
  catch { return; } // Retry on a later tick; leave the order untouched.
  return applyAsaasPix(order, payment);
}

type WorkerState = typeof globalThis & { __itamarPixReconciliation?: true };
export function startPixReconciliation() {
  const worker = globalThis as WorkerState;
  if (worker.__itamarPixReconciliation || process.env.NEXT_PHASE === "phase-production-build") return;
  worker.__itamarPixReconciliation = true;
  let busy = false;
  const timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try { await reconcileOnePix(); }
    catch { console.error("Falha interna na conferência automática de Pix."); }
    finally { busy = false; }
  }, GLOBAL_INTERVAL);
  timer.unref();
}
