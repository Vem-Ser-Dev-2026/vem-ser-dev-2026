export type NavLink = {
  label: string;
  href: string;
};

export const navLinks: NavLink[] = [
  { label: "Início", href: "/" },
  { label: "Encontrar Artistas", href: "/artistas" },
  { label: "Mapa Cultural", href: "/mapa" },
  { label: "Cadastre-se", href: "/cadastro" },
  { label: "Eventos", href: "/eventos" },
  { label: "Sobre o Projeto", href: "/sobre" },
  { label: "Contato", href: "/contato" },
];
