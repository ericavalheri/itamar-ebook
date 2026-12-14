import { createHash } from "node:crypto";
import { db, type Order } from "./db";

const week = 7 * 24 * 60 * 60;
const origin = "https://honestamenteitamar.com.br";
const products = new Set(["adicional-periculosidade", "adicional-insalubridade"]);
const browserCookie = /^fb\.1\.\d{13}\.[0-9]{1,24}$/;
const clickCookie = /^fb\.1\.\d{13}\.[A-Za-z0-9_-]{8,190}$/;

function config() {
  const id = process.env.META_PIXEL_ID;
  const token = process.env.META_CAPI_TOKEN;
  return id && /^[0-9]{10,25}$/.test(id) && token && process.env.META_CAPI_ENABLED === "true" ? {id,token} : null;
}

function schema() {
  db.exec(`CREATE TABLE IF NOT EXISTS meta_purchase_outbox (
    order_id TEXT PRIMARY KEY, event_id TEXT NOT NULL, ua TEXT NOT NULL,
    fbp TEXT, fbc TEXT, captured_at INTEGER NOT NULL,
    paid_at INTEGER, sent_at INTEGER, claimed_until INTEGER NOT NULL DEFAULT 0
  )`);
}

export function captureMetaAttribution(id: string, input: {
  choice?: string; ua: string | null; fbp?: string; fbc?: string;
}) {
  if (!config() || input.choice !== "yes" || !input.ua ||
      input.ua.length > 512 || /[\x00-\x1f\x7f]/.test(input.ua)) return;
  const fbp = browserCookie.test(input.fbp ?? "") ? input.fbp : null;
  const fbc = clickCookie.test(input.fbc ?? "") ? input.fbc : null;
  if (!fbp && !fbc) return;
  schema();
  const eventId = createHash("sha256").update("itamar-meta-purchase:v1:" + id).digest("hex");
  db.prepare(`INSERT OR IGNORE INTO meta_purchase_outbox
    (order_id,event_id,ua,fbp,fbc,captured_at) VALUES (?,?,?,?,?,?)`)
    .run(id,eventId,input.ua,fbp,fbc,Math.floor(Date.now()/1000));
}

// Call only after a successful, newly applied, provider-verified RECEIVED transition.
export function queueMetaPurchase(order: Order) {
  if (!config() || !products.has(order.produto) || !order.pago_at) return;
  schema();
  const now = Math.floor(Date.now()/1000);
  db.prepare(`UPDATE meta_purchase_outbox SET paid_at=?
    WHERE order_id=? AND captured_at>? AND paid_at IS NULL AND sent_at IS NULL`)
    .run(now,order.id,now-week);
}

type Job = {order_id:string;event_id:string;ua:string;fbp:string|null;fbc:string|null;
  paid_at:number;produto:string;valor_centavos:number};

export async function flushMetaPurchase(orderId?: string) {
  const c = config();
  if (!c) return;
  schema();
  const now = Math.floor(Date.now()/1000);
  db.prepare("DELETE FROM meta_purchase_outbox WHERE captured_at<?").run(now-week);
  const job = db.transaction(() => {
    const row = db.prepare(`SELECT m.*,o.produto,o.valor_centavos FROM meta_purchase_outbox m
      JOIN orders o ON o.id=m.order_id
      WHERE o.status='aprovado' AND m.paid_at IS NOT NULL AND m.sent_at IS NULL
      AND m.claimed_until <= ? AND (? IS NULL OR m.order_id=?) ORDER BY m.paid_at LIMIT 1`)
      .get(now,orderId??null,orderId??null) as Job|undefined;
    if (row) db.prepare("UPDATE meta_purchase_outbox SET claimed_until=? WHERE order_id=?")
      .run(now+120,row.order_id);
    return row;
  })();
  if (!job || !products.has(job.produto) || !Number.isInteger(job.valor_centavos) || job.valor_centavos <= 0) return;
  const data = [{
    event_name:"Purchase",event_time:job.paid_at,event_id:job.event_id,action_source:"website",
    event_source_url:origin+"/livros/"+job.produto,
    user_data:{client_user_agent:job.ua,...(job.fbp ? {fbp:job.fbp}:{}),...(job.fbc ? {fbc:job.fbc}:{})},
    custom_data:{value:job.valor_centavos/100,currency:"BRL",content_type:"product",content_ids:[job.produto]},
  }];
  try {
    const test = process.env.META_CAPI_TEST_EVENT_CODE;
    const response = await fetch("https://graph.facebook.com/v25.0/"+c.id+"/events", {
      method:"POST",redirect:"error",headers:{"Authorization":"Bearer "+c.token,"Content-Type":"application/json"},
      body:JSON.stringify({data,...(test ? {test_event_code:test}:{})}),signal:AbortSignal.timeout(3000)
    });
    if (response.ok && (await response.json()).events_received === 1) {
      db.prepare("UPDATE meta_purchase_outbox SET sent_at=?, ua='', fbp=NULL, fbc=NULL WHERE order_id=?")
        .run(now,job.order_id);
    }
  } catch { /* A separate retry handles outages without affecting Pix or access. */ }
}

