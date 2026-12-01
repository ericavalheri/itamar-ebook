import { randomBytes } from "node:crypto";
import { adminIdentity } from "@/lib/admin-accounts";
import { editorialVolumes } from "@/lib/editorial-review";
import { readPrivateManuscript } from "@/lib/reader-content";
import { applyVolumeOneLayout } from "@/lib/reader-volume-one-layout";
import { applyVolumeOneMobileMath } from "@/lib/reader-mobile-math";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(_request: Request, {params}: {params: Promise<{slug:string}>}) {
  if (!(await adminIdentity())) {
    return new Response(null, { status: 303, headers: {...privateHeaders, Location: "/admin/login"} });
  }
  const {slug} = await params;
  const book = editorialVolumes.find((item) => item.slug === slug);
  if (!book) return new Response("E-book não encontrado.", {status:404, headers:privateHeaders});
  const manuscript = await readPrivateManuscript(book.file);
  if (!manuscript) return new Response("E-book temporariamente indisponível para revisão.", {status:503, headers:privateHeaders});
  const nonce = randomBytes(16).toString("base64url");
  const prepared = slug === "adicional-periculosidade"
    ? applyVolumeOneMobileMath(applyVolumeOneLayout(manuscript)) : manuscript;
  const navigation = '<nav aria-label="Revisão editorial" style="padding:.85rem 1rem;background:#173653;color:white;text-align:center;font:600 14px/1.5 system-ui,sans-serif"><a style="color:inherit" href="/admin/revisao">Voltar aos volumes em revisão</a> · Prévia privada</nav>';
  const html = prepared.replace(/<body(?:\s[^>]*)?>/i, (tag) => tag + navigation)
    .replace(/<script(?=[\s>])/gi, () => `<script nonce="${nonce}"`);
  return new Response(html, { headers: {
    ...privateHeaders, "Content-Type":"text/html; charset=utf-8",
    "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`,
  }});
}
