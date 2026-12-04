"use client";

import { useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { MapPin, X } from "lucide-react";
import type { ArtistSummary } from "@/data/artists";
import { ArtistPhoto } from "@/components/artist-photo";

type CulturalMapProps = {
  artists: ArtistSummary[];
  /** Nomes reais de `categoria` (ver `listCategoriaNomes`). */
  categories: string[];
};

const ALL_MAP_CATEGORIES_LABEL = "Todos";

// Leaflet usa `window`/`document` no import -- precisa ficar fora do SSR.
const LeafletMap = dynamic(
  () => import("@/components/leaflet-map").then((mod) => mod.LeafletMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
        Carregando mapa…
      </div>
    ),
  },
);

/**
 * Único trecho client-side da tela /mapa: filtro por categoria (seleção
 * única) + marcadores do mapa ilustrativo + card flutuante de detalhe do
 * artista selecionado. Recebe a lista completa de artistas como prop
 * (Server Component pai cuida da carga dos dados).
 */
export function CulturalMap({ artists, categories }: CulturalMapProps) {
  const [category, setCategory] = useState<string>(ALL_MAP_CATEGORIES_LABEL);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const visibleArtists = useMemo(() => {
    if (category === ALL_MAP_CATEGORIES_LABEL) return artists;
    return artists.filter((artist) => artist.category === category);
  }, [artists, category]);

  // Deriva o artista selecionado da lista visível: se o filtro mudar e o
  // artista selecionado deixar de aparecer, o card fecha sozinho (sem
  // precisar de um efeito separado para sincronizar o estado).
  const selectedArtist =
    visibleArtists.find((artist) => artist.slug === selectedSlug) ?? null;

  // Troca de categoria sempre fecha o card aberto: zera `selectedSlug` aqui
  // (e não só quando o artista selecionado some da lista filtrada), senão
  // voltar para a categoria original reabriria o card sozinho.
  function handleCategoryChange(next: string) {
    setCategory(next);
    setSelectedSlug(null);
  }

  return (
    <section className="bg-background py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex min-w-0 flex-1 flex-wrap gap-2">
          <CategoryChip
            active={category === ALL_MAP_CATEGORIES_LABEL}
            onClick={() => handleCategoryChange(ALL_MAP_CATEGORIES_LABEL)}
          >
            {ALL_MAP_CATEGORIES_LABEL}
          </CategoryChip>
          {categories.map((option) => (
            <CategoryChip
              key={option}
              active={category === option}
              onClick={() => handleCategoryChange(option)}
            >
              {option}
            </CategoryChip>
          ))}
        </div>

        <div className="relative z-0 mt-8 aspect-[4/3] w-full overflow-hidden rounded-[2rem] border border-border bg-secondary/60 shadow-lift sm:aspect-[16/9]">
          <LeafletMap
            artists={visibleArtists}
            selectedSlug={selectedArtist?.slug ?? null}
            onSelect={setSelectedSlug}
          />

          {selectedArtist ? (
            <div className="absolute bottom-4 right-4 z-10 w-60 rounded-2xl border border-border bg-card p-4 shadow-lift sm:bottom-6 sm:right-6 sm:w-72">
              <button
                type="button"
                onClick={() => setSelectedSlug(null)}
                aria-label="Fechar"
                className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>

              <div className="flex items-center gap-3 pr-6">
                <div className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-full border border-border">
                  <ArtistPhoto
                    image={selectedArtist.image}
                    alt={selectedArtist.name}
                    sizes="56px"
                    iconClassName="h-5 w-5"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-heading text-sm font-bold text-foreground">
                    {selectedArtist.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selectedArtist.category}
                  </p>
                </div>
              </div>

              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" aria-hidden />
                {selectedArtist.neighborhood}
              </p>

              <Link
                href={`/artistas/${selectedArtist.slug}`}
                className="mt-4 flex h-9 w-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
              >
                Ver perfil
              </Link>
            </div>
          ) : null}
        </div>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Mapa com OpenStreetMap. Posição aproximada por bairro -- não
          representa o endereço exato de cada artista.
        </p>
      </div>
    </section>
  );
}

function CategoryChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "bg-primary text-primary-foreground"
          : "border border-border bg-white text-muted-foreground hover:border-primary hover:text-primary"
      }`}
    >
      {children}
    </button>
  );
}
