import type { Metadata } from "next";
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

export default async function MapaPage() {
  const [artists, categories] = await Promise.all([
    listArtistasPublicos(),
    listCategoriaNomes(),
  ]);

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

        <CulturalMap
          artists={artists.map(toArtistSummary)}
          categories={categories}
        />
      </main>
      <SiteFooter />
    </>
  );
}
