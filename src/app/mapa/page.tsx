import type { Metadata } from "next";
import { Suspense } from "react";
import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CulturalMap } from "@/components/cultural-map";
import { toArtistSummary } from "@/data/artists";
import {
  listArtistasPublicos,
  listCategoriaNomes,
} from "@/lib/supabase/artistas-publicos";

export const metadata: Metadata = {
  title: "Mapa Cultural | Arte Piracicaba",
  description:
    "Explore o mapa cultural de Piracicaba e descubra artistas de cada região clicando nos marcadores.",
};

// Busca artistas reais no Supabase em runtime -- mesma solução de
// admin/(protected)/layout.tsx pra driblar o bloqueio do Cache Components.
export const instant = false;

/**
 * `MapaPage` em si NÃO busca dado nenhum -- só teria aqui o `await` da
 * 0003 (que travava direto nesta função). Achado via logs do Vercel
 * (VSD26-43): com `cacheComponents: true`, o Next tenta prerenderizar a
 * rota mesmo com `instant = false` (que só suprime o erro de validação de
 * navegação instantânea, não desliga o prerender -- ver
 * nextjs.org/docs/messages/instant-unrendered-segment). Sem um limite
 * `Suspense`, essa tentativa de prerender aborta o `fetch()` pro Supabase no
 * meio do caminho ("During prerendering, fetch() rejects when the prerender
 * is complete"), e em produção isso se manifestava como a página inteira
 * falhando ao carregar pra alguns visitantes. Fix documentado pelo próprio
 * Next.js (guia de Caching): isolar a parte sem cache num Server Component
 * assíncrono separado, dentro de um `Suspense` com fallback -- o shell
 * estático (hero + fallback do mapa) é servido na hora, e os dados reais
 * chegam depois, sem abortar nenhum fetch em andamento.
 */
export default function MapaPage() {
  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main>
        <section className="bg-sky pt-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="inline-flex items-center rounded-full bg-secondary px-4 py-1.5 text-xs font-semibold text-primary">
              FUNCIONALIDADE PRINCIPAL
            </span>
            <h1 className="mt-4 font-heading text-4xl font-bold text-foreground sm:text-5xl">
              Mapa Cultural de Piracicaba
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
              Clique nos marcadores para conhecer os artistas de cada região.
            </p>
          </div>
        </section>

        <Suspense fallback={<MapaFallback />}>
          <MapaCultural />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function MapaCultural() {
  const [artists, categories] = await Promise.all([
    listArtistasPublicos(),
    listCategoriaNomes(),
  ]);

  return (
    <CulturalMap
      artists={artists.map(toArtistSummary)}
      categories={categories}
    />
  );
}

function MapaFallback() {
  return (
    <section className="bg-background py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative mt-8 flex aspect-[4/3] w-full items-center justify-center rounded-[2rem] border border-border bg-secondary/60 text-sm text-muted-foreground shadow-lift sm:aspect-[16/9]">
          Carregando mapa…
        </div>
      </div>
    </section>
  );
}
