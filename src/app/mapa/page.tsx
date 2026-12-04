import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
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
 * `MapaPage` em si NÃO busca dado nenhum. Achado via logs do Vercel
 * (VSD26-43): com `cacheComponents: true`, mesmo dentro de um `Suspense`,
 * `/mapa` continuava sendo servido via cache ISR (`X-Vercel-Cache: HIT`,
 * `X-Nextjs-Stale-Time: 300` -- confirmado com `curl -I` em produção). A
 * cada ~5min essa cache expira e o Next reexecuta a rota inteira (shell +
 * conteúdo do Suspense) pra gerar um novo snapshot estático -- e essa
 * regeneração passa pelo mesmo mecanismo de prerender do build, que aborta o
 * `fetch()` pro Supabase no meio do caminho ("During prerendering, fetch()
 * rejects when the prerender is complete"). Em produção isso se manifestava
 * como a página ficando sem o mapa e depois travando/falhando pra alguns
 * visitantes -- bate com o "atrasado" que acontecia pros usuários que
 * calhavam de disparar essa regeneração.
 *
 * Fix: `await connection()` (next/server) em `MapaCultural`, abaixo -- API
 * oficial do Next.js pra marcar um trecho como genuinamente por-requisição,
 * tirando-o do caminho de prerender/regeneração ISR por completo. Sem
 * prerender tentado aqui, não tem fetch pra abortar.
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
  await connection();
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
