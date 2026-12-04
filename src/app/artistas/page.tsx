import type { Metadata } from "next";
import { Suspense } from "react";
import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ArtistsBrowser } from "@/components/artists-browser";
import { toArtistSummary } from "@/data/artists";
import {
  listArtistasPublicos,
  listBairroNomes,
  listCategoriaNomes,
} from "@/lib/supabase/artistas-publicos";

export const metadata: Metadata = {
  title: "Encontre um Artista | Arte Piracicaba",
  description:
    "Filtre por categoria, região e tipo de serviço para encontrar artistas e talentos culturais de Piracicaba.",
};

// Busca artistas reais no Supabase em runtime -- com Cache Components isso
// bloqueia o prerender estático a menos que a rota vire dinâmica (mesma
// solução já usada em admin/(protected)/layout.tsx).
export const instant = false;

/**
 * `ArtistasPage` só monta o shell + hero (sem dado nenhum); a busca real
 * fica em `ArtistasBrowserData`, Server Component assíncrono à parte, dentro
 * de `Suspense`. Achado via logs do Vercel (VSD26-43): com `cacheComponents:
 * true`, `instant = false` não desliga a tentativa de prerender da rota (só
 * suprime o erro de validação de navegação instantânea -- ver
 * nextjs.org/docs/messages/instant-unrendered-segment). Sem um limite
 * `Suspense`, essa tentativa aborta o `fetch()` pro Supabase no meio do
 * caminho, e em produção isso podia derrubar a página inteira pra alguns
 * visitantes.
 */
export default function ArtistasPage() {
  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main>
        <section className="bg-sky pt-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="inline-flex items-center rounded-full bg-secondary px-4 py-1.5 text-xs font-semibold text-primary">
              Busca
            </span>
            <h1 className="mt-4 font-heading text-4xl font-bold text-foreground sm:text-5xl">
              Encontre um Artista
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
              Filtre por categoria, região e tipo de serviço.
            </p>
          </div>
        </section>

        <Suspense fallback={<ArtistasBrowserFallback />}>
          <ArtistasBrowserData />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

function ArtistasBrowserFallback() {
  return (
    <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-20 text-sm text-muted-foreground">
      Carregando artistas…
    </div>
  );
}

async function ArtistasBrowserData() {
  const [artists, categories, neighborhoods] = await Promise.all([
    listArtistasPublicos(),
    listCategoriaNomes(),
    listBairroNomes(),
  ]);

  return (
    <ArtistsBrowser
      artists={artists.map(toArtistSummary)}
      categories={categories}
      neighborhoods={neighborhoods}
    />
  );
}
