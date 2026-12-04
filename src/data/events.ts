export type EventType =
  | "Chamamento"
  | "Contratação"
  | "Expositores"
  | "Curadoria"
  | "Oficineiros";

export type EventItem = {
  slug: string;
  /** Tipo da oportunidade — pílula de destaque sobre a imagem do card. */
  type: EventType;
  /**
   * Categoria do evento. Mesmo conjunto de nomes da tabela `categoria`
   * (ver `listCategoriaNomes` em `@/lib/supabase/artistas-publicos`) — as
   * categorias usadas aqui (Música, Artesanato, Cultura Popular, Artes
   * Visuais, Dança) são um subconjunto dela, por isso não há um array
   * separado de categorias de evento.
   */
  category: string;
  title: string;
  /** Data de exibição já formatada, como aparece no Golden Master (ex. "15 Nov 2026" ou "Jan 2027"). */
  date: string;
  location: string;
  /** Descrição curta — usada tanto no card da listagem quanto no detalhe (mesmo texto, sem versão expandida). */
  description: string;
  /** Lista de requisitos (ícone de check no detalhe). Vazio = nenhum requisito visível no Golden Master para este evento. */
  requirements: string[];
  /** Caminho da imagem de capa. `null` = sem asset real (usa placeholder visual). */
  image: string | null;
};

/**
 * REIMPLEMENT: o Golden Master (https://prefeideadev.lovable.app/eventos)
 * mostra uma foto de capa real para cada um dos 6 eventos — não há esses
 * assets disponíveis neste protótipo, então todos os eventos caem no
 * placeholder visual de `EventCover` (mesma intenção: capa com imagem,
 * implementação diferente por limitação de dados, mesmo padrão já usado em
 * `artists.ts` para "Grupo Raízes do Cururu" e "DJ Maré").
 *
 * Textos (data, local, descrição, requisitos) e slugs conferidos ao vivo no
 * Golden Master em 2026-12-02, inclusive os eventos 5 e 6 que não tinham
 * slug/descrição confirmados no levantamento anterior.
 */
export const events: EventItem[] = [
  {
    slug: "festival-cultural",
    type: "Chamamento",
    category: "Música",
    title: "Festival Cultural da Rua do Porto",
    date: "15 Nov 2026",
    location: "Rua do Porto",
    description:
      "Oportunidade fictícia para músicos e grupos locais se apresentarem em palco à beira do rio.",
    requirements: [
      "Ter perfil aprovado na plataforma",
      "Residir ou atuar em Piracicaba",
      "Disponibilidade na data do evento",
    ],
    image: null,
  },
  {
    slug: "apresentacao-musical",
    type: "Contratação",
    category: "Música",
    title: "Apresentação Musical no Parque",
    date: "22 Nov 2026",
    location: "Parque da Rua do Porto",
    description:
      "Busca por artistas para apresentação acústica de fim de tarde em espaço público.",
    requirements: [
      "Ter perfil aprovado na plataforma",
      "Residir ou atuar em Piracicaba",
      "Disponibilidade na data do evento",
    ],
    image: null,
  },
  {
    slug: "feira-artesanato",
    type: "Expositores",
    category: "Artesanato",
    title: "Feira de Artesanato Regional",
    date: "29 Nov 2026",
    location: "Engenho Central",
    description:
      "Espaço para artesãos exporem e comercializarem seus trabalhos.",
    requirements: [
      "Ter perfil aprovado na plataforma",
      "Residir ou atuar em Piracicaba",
      "Disponibilidade na data do evento",
    ],
    image: null,
  },
  {
    slug: "evento-municipal",
    type: "Chamamento",
    category: "Cultura Popular",
    title: "Evento Municipal de Fim de Ano",
    date: "12 Dez 2026",
    location: "Praça José Bonifácio",
    description:
      "Exemplo de convocação para atrações culturais diversas em evento de fim de ano.",
    requirements: [
      "Ter perfil aprovado na plataforma",
      "Residir ou atuar em Piracicaba",
      "Disponibilidade na data do evento",
    ],
    image: null,
  },
  {
    slug: "exposicao-arte",
    type: "Curadoria",
    category: "Artes Visuais",
    title: "Exposição Coletiva de Arte",
    date: "05 Dez 2026",
    location: "Pinacoteca (exemplo)",
    description:
      "Seleção de obras de artistas visuais locais para exposição coletiva.",
    requirements: [
      "Ter perfil aprovado na plataforma",
      "Residir ou atuar em Piracicaba",
      "Disponibilidade na data do evento",
    ],
    image: null,
  },
  {
    slug: "oficina-cultural",
    type: "Oficineiros",
    category: "Dança",
    title: "Oficina Cultural nos Bairros",
    date: "Jan 2027",
    location: "Centros comunitários",
    description:
      "Busca por artistas para ministrar oficinas gratuitas em diferentes regiões.",
    requirements: [
      "Ter perfil aprovado na plataforma",
      "Residir ou atuar em Piracicaba",
      "Disponibilidade na data do evento",
    ],
    image: null,
  },
];
