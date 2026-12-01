import Link from "next/link";
import { editorialVolumes } from "@/lib/editorial-review";

export default function EditorialReviewPage() {
  return (
    <section aria-labelledby="editorial-title">
      <span className="label">Prévia privada</span>
      <h1 id="editorial-title">Revisão dos e-books</h1>
      <p>Confira o material completo antes da divulgação. A leitura aqui não cria pedidos nem cobranças.</p>
      <div style={{display:"grid", gap:16, gridTemplateColumns:"repeat(auto-fit, minmax(min(230px, 100%), 1fr))"}}>
        {editorialVolumes.map((book, i) => (
          <article key={book.slug} className="card" style={{padding:20}}>
            <span className="label">Volume {i + 1}</span>
            <h2>{book.title}</h2>
            <Link className="btn btn-primary" href={`/admin/revisao/${book.slug}`} prefetch={false}>Abrir e-book completo</Link>
          </article>
        ))}
      </div>
    </section>
  );
}
