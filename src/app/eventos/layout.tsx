import type { Metadata } from "next";

/**
 * Metadata do segmento /eventos vive aqui (Server Component) porque
 * `page.tsx` e `[slug]/page.tsx` agora são Client Components que buscam os
 * dados no Supabase via `useEffect` (VSD26-XX) -- Next.js não permite
 * exportar `metadata`/`generateMetadata` de um arquivo "use client". O
 * título por evento (antes gerado por `generateMetadata` a partir do mock)
 * cai neste título genérico; é a troca aceita ao mover a busca pro cliente.
 */
export const metadata: Metadata = {
  title: "Eventos e Oportunidades | Arte Piracicaba",
  description: "Chamadas e contratações para artistas locais.",
};

// Mesmo achado documentado em `src/app/admin/(protected)/layout.tsx`: o
// Next.js (feature "Cache Components") não consegue pré-renderizar/validar
// navegação instantânea neste segmento porque todo o conteúdo de
// `page.tsx`/`[slug]/page.tsx` é renderizado no cliente (busca via
// `useEffect`, sem conteúdo estático pra validar). `instant = false` é a
// saída documentada pelo próprio Next.js para esse caso
// (nextjs.org/docs/messages/instant-unrendered-segment).
export const instant = false;

export default function EventosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
