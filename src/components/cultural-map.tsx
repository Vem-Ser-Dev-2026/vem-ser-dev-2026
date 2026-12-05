"use client";

import { Component, useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import type { ArtistSummary } from "@/data/artists";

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
 * Cobre o `LeafletMap` porque `next/dynamic(..., {ssr:false})` só trata a
 * falha de CARREGAR o chunk (via `loading`) -- qualquer erro já no RENDER
 * do Leaflet (ex. falha de montagem em algum Chrome mobile específico,
 * achado do VSD26-43) sobe sem captura sem isso.
 */
class MapErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Erro ao renderizar o mapa:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
          Não foi possível carregar o mapa. Tente recarregar a página.
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Único trecho client-side da tela /mapa: filtro por categoria (seleção
 * única) + mapa (marcadores, popup de detalhe e link pro perfil ficam em
 * `leaflet-map.tsx`). Recebe a lista completa de artistas como prop (Server
 * Component pai cuida da carga dos dados).
 */
export function CulturalMap({ artists, categories }: CulturalMapProps) {
  const [category, setCategory] = useState<string>(ALL_MAP_CATEGORIES_LABEL);

  const visibleArtists = useMemo(() => {
    if (category === ALL_MAP_CATEGORIES_LABEL) return artists;
    return artists.filter((artist) => artist.category === category);
  }, [artists, category]);

  return (
    <section className="bg-background py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex min-w-0 flex-1 flex-wrap gap-2">
          <CategoryChip
            active={category === ALL_MAP_CATEGORIES_LABEL}
            onClick={() => setCategory(ALL_MAP_CATEGORIES_LABEL)}
          >
            {ALL_MAP_CATEGORIES_LABEL}
          </CategoryChip>
          {categories.map((option) => (
            <CategoryChip
              key={option}
              active={category === option}
              onClick={() => setCategory(option)}
            >
              {option}
            </CategoryChip>
          ))}
        </div>

        <div className="relative z-0 mt-8 aspect-[4/3] w-full overflow-hidden rounded-[2rem] border border-border bg-secondary/60 sm:aspect-[16/9]">
          <MapErrorBoundary>
            <LeafletMap artists={visibleArtists} />
          </MapErrorBoundary>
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
