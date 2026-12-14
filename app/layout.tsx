import MetaMarketing from "./MetaMarketing";
import { salesEnabled, PREVIEW_MESSAGE } from "@/lib/sales";
export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const fraunces = localFont({
  src: "./fonts/fraunces-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-display",
  display: "swap",
});

const inter = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Adicional de Periculosidade | E-book Itamar",
  description:
    "Revista digital sobre adicional de periculosidade: quem tem direito, como calcular e como conferir no holerite.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pixelId = process.env.META_PIXEL_ID || "";
  return (
    <html lang="pt-BR" className={`${fraunces.variable} ${inter.variable}`}>
      <body>
        {!salesEnabled() && (
          <aside aria-label="Status do lançamento" style={{ padding: "14px 20px", background: "#111d2f", color: "#fffaf1", textAlign: "center", fontSize: "0.9rem" }}>
            {PREVIEW_MESSAGE}
          </aside>
        )}
        {children}
        {/^[0-9]{10,25}$/.test(pixelId) && <MetaMarketing pixelId={pixelId} />}
      </body>
    </html>
  );
}
