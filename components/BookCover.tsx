import { useId } from "react";

export default function BookCover({
  serie,
  titulo,
  aspectRatio = "3 / 4",
  titleSize = "1.3rem",
}: {
  serie: string;
  titulo: string;
  aspectRatio?: string;
  titleSize?: string;
}) {
  const portraitClip = `book-cover-portrait-${useId()}`;
  const volume = titulo === "Adicional de Periculosidade" ? "01"
    : titulo === "Adicional de Insalubridade" ? "02" : null;
  if (volume) {
    return (
      <div className="book-cover" style={{ aspectRatio }}>
        <img
          src={`/media/itamar-com-autor-volume-${volume}.webp`}
          width={900}
          height={1200}
          alt={`${titulo}. Volume ${volume}. Autor: Itamar Revoredo Kunert.`}
          style={{ display: "block", width: "100%", height: "100%", position: "absolute", inset: 0, objectFit: "contain" }}
        />
        <svg
          viewBox="0 0 900 1200"
          aria-hidden="true"
          focusable="false"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
        >
          <defs>
            <clipPath id={portraitClip}>
              <circle cx="117.5" cy="1133.1" r="30.7" />
            </clipPath>
          </defs>
          <image
            href="/media/itamar-revoredo-kunert.webp"
            x="86.3" y="1101.2" width="62.4" height="78"
            clipPath={`url(#${portraitClip})`}
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`book-cover${titulo === "Adicional de Periculosidade" ? " book-cover-periculosidade" : ""}`}
      style={{ aspectRatio }}
    >
      <div className="book-cover-content">
        <span className="book-cover-serie">{serie}</span>
        <div>
          <div className="book-cover-rule" />
          <h3 className="book-cover-titulo" style={{ fontSize: titleSize, margin: 0 }}>
            {titulo}
          </h3>
        </div>
      </div>
    </div>
  );
}
