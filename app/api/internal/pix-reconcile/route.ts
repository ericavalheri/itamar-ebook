import { createHmac, timingSafeEqual } from "node:crypto";
import { reconcileOnePix } from "@/lib/pix-reconcile-worker";

import { flushMetaPurchase } from "@/lib/meta-purchase";

export const runtime = "nodejs";

const headers = {"Cache-Control":"private, no-store"};

export async function POST(req: Request) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  const stamp = req.headers.get("x-itamar-cron-time") ?? "";
  const signature = req.headers.get("x-itamar-cron-signature") ?? "";
  if (!secret || secret.length < 32 || !/^\d{10}$/.test(stamp) ||
      !/^[0-9a-f]{64}$/.test(signature) ||
      Math.abs(Date.now() - Number(stamp) * 1000) > 90_000) {
    return Response.json({ok:false}, {status:401,headers});
  }
  const expected = createHmac("sha256",secret).update("itamar/pix-reconcile:v1:"+stamp).digest();
  if (!timingSafeEqual(expected,Buffer.from(signature,"hex"))) {
    return Response.json({ok:false}, {status:401,headers});
  }
  try {
    if (process.env.PIX_RECONCILE_ENABLED !== "true") {
      return Response.json({ok:true,mode:"disabled"}, {headers});
    }
    await reconcileOnePix();
    try { await flushMetaPurchase(); } catch {}
    return Response.json({ok:true,mode:"checked"}, {headers});
  } catch {
    console.error("Falha na tarefa agendada de conferência de Pix.");
    return Response.json({ok:false}, {status:503,headers});
  }
}
