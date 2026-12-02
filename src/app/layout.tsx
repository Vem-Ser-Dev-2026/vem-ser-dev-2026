import type { Metadata } from "next";
import { Figtree, Bricolage_Grotesque } from "next/font/google";
import { SITE_URL } from "@/lib/site-url";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const SITE_DESCRIPTION =
  "Protótipo de proposta de plataforma cultural para a Prefeitura de Piracicaba — encontre, divulgue e contrate talentos locais.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Arte Piracicaba",
  description: SITE_DESCRIPTION,
  openGraph: {
    title: "Arte Piracicaba",
    description: SITE_DESCRIPTION,
    siteName: "Arte Piracicaba",
    locale: "pt_BR",
    type: "website",
    images: ["/images/artistas/hero.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Arte Piracicaba",
    description: SITE_DESCRIPTION,
    images: ["/images/artistas/hero.jpg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${figtree.variable} ${bricolageGrotesque.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
