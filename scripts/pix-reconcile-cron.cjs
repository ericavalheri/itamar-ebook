const { createHmac } = require("node:crypto");

async function main() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("Configuração da tarefa ausente.");
  const stamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256",secret).update("itamar/pix-reconcile:v1:"+stamp).digest("hex");
  const res = await fetch("https://honestamenteitamar.com.br/api/internal/pix-reconcile",{
    method:"POST", redirect:"error", signal:AbortSignal.timeout(25000),
    headers:{"x-itamar-cron-time":stamp,"x-itamar-cron-signature":signature},
  });
  if (!res.ok) throw new Error("A tarefa recebeu HTTP "+res.status);
  const result = await res.json();
  if (result.ok !== true || !["disabled","checked"].includes(result.mode)) {
    throw new Error("A tarefa recebeu resposta inesperada.");
  }
  console.log("Pix reconciliation: "+result.mode);
}
main().catch((err)=>{console.error(err instanceof Error?err.message:"Falha na tarefa.");process.exitCode=1;});
