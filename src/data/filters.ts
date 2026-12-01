/**
 * Opções de filtro da busca de artistas (/artistas).
 * Espelham exatamente as categorias/bairros/tipos de serviço do Golden Master
 * (https://prefeideadev.lovable.app/artistas).
 */

export const ARTIST_CATEGORIES = [
  "Música",
  "Dança",
  "Teatro",
  "Artes Visuais",
  "Fotografia",
  "Artesanato",
  "Cultura Popular",
  "DJ",
  "Outros",
] as const;

export const ARTIST_NEIGHBORHOODS = [
  "Centro",
  "Vila Rezende",
  "Paulista",
  "Piracicamirim",
  "Santa Terezinha",
  "Nova Piracicaba",
  "Água Branca",
  "Santa Rosa",
] as const;

export const ARTIST_SERVICE_TYPES = [
  "Apresentações",
  "Eventos",
  "Festas",
  "Shows",
  "Oficinas",
  "Exposições",
  "Outros",
] as const;

export const ALL_CATEGORIES_LABEL = "Todas";
export const ALL_NEIGHBORHOODS_LABEL = "Todas as regiões";
export const ALL_SERVICE_TYPES_LABEL = "Todos";
