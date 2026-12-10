import type { Metadata } from "next";

// Título, descrição e miniatura próprios da Missão Patrimônio, para o link
// compartilhado (WhatsApp, redes) mostrar o jogo e não o cartão geral do portal.
const URL_JOGO = "https://desdobroprod-eng.github.io/transparencia10/fiscalize/";
const IMAGEM = "https://desdobroprod-eng.github.io/transparencia10/og-missao-patrimonio-transparencia.jpg";
const TITULO = "Missão Patrimônio: confira as obras do Centro de São Luís";
const DESCRICAO =
  "Jogo de fiscalização cidadã. Cada luz no mapa é uma obra de patrimônio paga com dinheiro público: vá até lá, registre o que encontrou e ganhe pontos.";

export const metadata: Metadata = {
  title: "Missão Patrimônio",
  description: DESCRICAO,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: URL_JOGO,
    siteName: "Portal Transparência Cultural do Brasil",
    title: TITULO,
    description: DESCRICAO,
    images: [{ url: IMAGEM, width: 1200, height: 630, alt: "Missão Patrimônio: o Centro de São Luís em 3D ao pôr do sol" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITULO,
    description: DESCRICAO,
    creator: "@benhurreal",
    images: [IMAGEM],
  },
};

export default function FiscalizeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
