import type { Metadata } from "next";
import { AdminGuard } from "@/components/admin/admin-guard";

export const metadata: Metadata = {
  title: "Área administrativa | Arte Piracicaba",
  robots: { index: false, follow: false },
};

// Achado do gate de testes (Ken): o Next.js (feature "Cache Components")
// não consegue validar suporte a navegação instantânea neste segmento
// porque todo o conteúdo é renderizado no cliente (AdminGuard decide o que
// mostrar só depois de checar sessão/papel admin -- não há conteúdo
// estático pra validar). Área interna, atrás de login, sem necessidade
// real de prefetch instantâneo -- `instant = false` é a saída documentada
// pelo próprio Next.js para esse caso (nextjs.org/docs/messages/instant-unrendered-segment).
export const instant = false;

export default function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminGuard>{children}</AdminGuard>;
}
