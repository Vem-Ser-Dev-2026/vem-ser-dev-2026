export type FeaturedArtist = {
  slug: string;
  name: string;
  category: string;
  neighborhood?: string;
  bio: string;
  image: string;
  featuredOnHome: boolean;
};

export const featuredArtists: FeaturedArtist[] = [
  {
    slug: "marina-sol",
    name: "Marina Sol",
    category: "Música",
    neighborhood: "Centro",
    bio: "Cantora e violonista de MPB e samba, com repertório autoral sobre o rio.",
    image: "/images/artistas/a1-marina-sol.jpg",
    featuredOnHome: true,
  },
  {
    slug: "rafael-movimento",
    name: "Rafael Movimento",
    category: "Dança",
    neighborhood: "Paulista",
    bio: "Bailarino contemporâneo e professor de oficinas para jovens.",
    image: "/images/artistas/a2-rafael-movimento.jpg",
    featuredOnHome: true,
  },
  {
    slug: "lia-murais",
    name: "Lia Murais",
    category: "Artes Visuais",
    neighborhood: "Vila Rezende",
    bio: "Muralista e pintora, transforma muros em galerias a céu aberto.",
    image: "/images/artistas/a3-lia-murais.jpg",
    featuredOnHome: true,
  },
  {
    slug: "cia-teatro-engenho",
    name: "Cia. Teatro do Engenho",
    category: "Teatro",
    neighborhood: "Santa Terezinha",
    bio: "Companhia de teatro de rua com espetáculos para toda a família.",
    image: "/images/artistas/a4-cia-teatro-engenho.jpg",
    featuredOnHome: true,
  },
  {
    slug: "bia-lentes",
    name: "Bia Lentes",
    category: "Fotografia",
    neighborhood: "Nova Piracicaba",
    bio: "Fotógrafa de eventos, retratos e paisagens da cidade.",
    image: "/images/artistas/a5-bia-lentes.jpg",
    featuredOnHome: false,
  },
  {
    slug: "seu-tiao-artesao",
    name: "Seu Tião Artesão",
    category: "Artesanato",
    neighborhood: "Santa Rosa",
    bio: "Artesão de palha e cerâmica, guardião de técnicas tradicionais.",
    image: "/images/artistas/a6-seu-tiao-artesao.jpg",
    featuredOnHome: false,
  },
];
