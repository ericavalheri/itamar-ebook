export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" &&
      process.env.PIX_RECONCILE_ENABLED === "true") {
    const { startPixReconciliation } = await import("./lib/pix-reconcile-worker");
    startPixReconciliation();
  }
}
