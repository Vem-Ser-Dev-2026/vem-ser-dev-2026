"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { MapPin, Waves, X } from "lucide-react";
import type { Artist } from "@/data/artists";
import { ArtistPhoto } from "@/components/artist-photo";
import { ARTIST_CATEGORIES } from "@/data/filters";

type CulturalMapProps = {
  artists: Artist[];
};

const ALL_MAP_CATEGORIES_LABEL = "Todos";

/**
 * Posição percentual (left/top) do marcador de cada artista no mapa
 * ilustrativo. REIMPLEMENT: o Golden Master não expõe coordenadas exatas
 * (é um mapa decorativo, sem mapa real por trás) — os percentuais abaixo
 * só buscam espalhar os marcadores por bairro de forma plausível, mesma
 * intenção ("um marcador por bairro"), posições exatas indisponíveis.
 */
const MARKER_POSITION: Record<string, { left: number; top: number }> = {
  "marina-sol": { left: 50, top: 42 },
  "rafael-movimento": { left: 22, top: 28 },
  "lia-murais": { left: 74, top: 26 },
  "cia-teatro-engenho": { left: 30, top: 72 },
  "bia-lentes": { left: 68, top: 70 },
  "seu-tiao-artesao": { left: 86, top: 50 },
  "grupo-cururu": { left: 14, top: 55 },
  "dj-mare": { left: 50, top: 14 },
};

/**
 * Único trecho client-side da tela /mapa: filtro por categoria (seleção
 * única) + marcadores do mapa ilustrativo + card flutuante de detalhe do
 * artista selecionado. Recebe a lista completa de artistas como prop
 * (Server Component pai cuida da carga dos dados).
 */
export function CulturalMap({ artists }: CulturalMapProps) {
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
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-1 flex-wrap gap-2">
            <CategoryChip
              active={category === ALL_MAP_CATEGORIES_LABEL}
              onClick={() => handleCategoryChange(ALL_MAP_CATEGORIES_LABEL)}
            >
              {ALL_MAP_CATEGORIES_LABEL}
            </CategoryChip>
            {ARTIST_CATEGORIES.map((option) => (
              <CategoryChip
                key={option}
                active={category === option}
                onClick={() => handleCategoryChange(option)}
              >
                {option}
              </CategoryChip>
            ))}
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-accent/15 px-4 py-1.5 text-xs font-semibold text-accent">
            <span aria-hidden>•</span>
            Dados fictícios — protótipo para demonstração
          </span>
        </div>

        <div className="relative mt-8 aspect-[4/3] w-full overflow-hidden rounded-[2rem] border border-border bg-secondary/60 shadow-lift sm:aspect-[16/9]">
          <MapDecoration />

          {visibleArtists.map((artist) => {
            const position = MARKER_POSITION[artist.slug] ?? {
              left: 50,
              top: 50,
            };
            const isSelected = artist.slug === selectedArtist?.slug;
            return (
              <div
                key={artist.slug}
                style={{ left: `${position.left}%`, top: `${position.top}%` }}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5"
              >
                <button
                  type="button"
                  onClick={() => setSelectedSlug(artist.slug)}
                  aria-label={`Ver ${artist.name}, ${artist.neighborhood}`}
                  aria-pressed={isSelected}
                  className={`relative h-12 w-12 overflow-hidden rounded-full border-2 border-card shadow-soft transition-transform hover:-translate-y-0.5 sm:h-14 sm:w-14 ${
                    isSelected ? "ring-2 ring-accent" : ""
                  }`}
                >
                  <ArtistPhoto
                    image={artist.image}
                    alt={artist.name}
                    sizes="56px"
                    iconClassName="h-5 w-5"
                  />
                </button>
                <span className="whitespace-nowrap rounded-full bg-card/90 px-2 py-0.5 text-[10px] font-medium text-foreground shadow-soft backdrop-blur">
                  {artist.neighborhood}
                </span>
              </div>
            );
          })}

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
          Mapa ilustrativo e simplificado. Na versão final, poderá ser
          integrado a um mapa real.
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

/**
 * Decoração puramente visual do mapa: linhas finas simulando ruas e uma
 * faixa indicando o Rio Piracicaba. Simplificado de propósito — não há
 * mapa real por trás (ver nota em MARKER_POSITION e a legenda da página).
 */
function MapDecoration() {
  return (
    <div className="absolute inset-0" aria-hidden>
      <div className="absolute left-[18%] top-0 h-full w-px bg-border/70" />
      <div className="absolute left-[55%] top-0 h-full w-px bg-border/70" />
      <div className="absolute left-[82%] top-0 h-full w-px bg-border/70" />
      <div className="absolute top-[20%] left-0 h-px w-full bg-border/70" />
      <div className="absolute top-[78%] left-0 h-px w-full bg-border/70" />

      <div className="absolute inset-x-0 top-[42%] h-[14%] -rotate-3 bg-gradient-river opacity-15" />
      <span className="absolute left-3 top-[44%] flex items-center gap-1.5 text-xs font-medium text-primary/70">
        <Waves className="h-3.5 w-3.5" />
        Rio Piracicaba
      </span>
    </div>
  );
}
