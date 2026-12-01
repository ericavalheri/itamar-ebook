// Presentation only, after the private source passes its SHA-256 verification.
const noteBoundary = "O texto original foi preservado sem alterações.</p></section></article>";
const firstCard = '<article><i>02</i><h3>Inflamáveis</h3>';
const supplemental = '<section class="chapter resources" id="direito" data-title="Atividades de risco">' +
  '<p class="chapter-label">Consulta rápida</p><h2>Atividades de risco citadas neste guia</h2><div class="risk-grid">';

export function applyVolumeOneLayout(html: string): string {
  const boundary = html.indexOf(noteBoundary);
  if (boundary < 0) return html;
  const after = boundary + noteBoundary.length;
  const next = html.indexOf(firstCard, after);
  if (next < after || html.slice(after, next).trim() || !html.includes('id="base-legal"')) return html;
  return html.slice(0, after - "</article>".length) + "\n" + supplemental +
    html.slice(next).replace('href="#conceito"', 'href="#cap-01"');
}
