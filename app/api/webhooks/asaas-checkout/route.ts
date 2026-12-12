import { POST as handleAsaasWebhook } from "../asaas/route";

// Fresh checkout subscription, separate from the retired queue.
// Authentication, payment lookup and idempotency remain in the existing handler.
export const runtime = "nodejs";

export async function POST(request: Request) {
  return handleAsaasWebhook(request);
}
