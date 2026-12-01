import Link from "next/link";
import { readerLoginConfigured } from "@/lib/sales";
import AcessarForm from "./AcessarForm";

export default async function AcessarPage({
  searchParams,
}: {
  searchParams: Promise<{ encerrado?: string }>;
}) {
  const configured = readerLoginConfigured();
  const { encerrado } = await searchParams;

  return (
    <main className="reader-journey">
      <header className="reader-journey-nav">
        <Link href="/" className="font-display">Honestamente, <strong>Itamar.</strong></Link>
        <Link href="/#biblioteca">Biblioteca</Link>
      </header>
      <section className="reader-journey-shell">
        <div className="reader-journey-intro">
          <span className="reader-journey-kicker">Biblioteca digital</span>
          <h1>Área de leitura</h1>
          <p>Entre com o e-mail da compra para abrir os seus e-books. Não precisa criar senha.</p>
        </div>
        <div className="reader-journey-card">
          {!configured ? <>
            <h2>Acesso em preparação</h2>
            <p>O acesso por e-mail será disponibilizado após a configuração e validação do lançamento.</p>
            <Link href="/#biblioteca" className="btn btn-secondary">Voltar para a biblioteca</Link>
          </> : <>
            {encerrado && (
              <p className="reader-journey-notice" role="status">
                Sua sessão foi encerrada porque o acesso foi aberto em outro lugar. Entre novamente abaixo.
              </p>
            )}
            <AcessarForm />
          </>}
        </div>
      </section>
    </main>
  );
}
