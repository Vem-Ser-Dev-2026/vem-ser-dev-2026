/**
 * Opções de filtro da busca de artistas (/artistas).
 *
 * Categoria e bairro vêm das tabelas reais (`listCategoriaNomes`/
 * `listBairroNomes` em `@/lib/supabase/artistas-publicos`) -- refletem o que
 * o admin cadastra. Tipo de serviço não tem tabela própria (é um filtro de
 * texto livre contra `artista.servicos`), por isso continua fixo aqui,
 * espelhando o Golden Master (https://prefeideadev.lovable.app/artistas).
 */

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
