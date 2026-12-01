import type { ReactNode } from "react";
import type { Artist } from "@/data/artists";

/**
 * Decide o destino real do botão "Entrar em contato": WhatsApp (wa.me) se o
 * artista tiver telefone, senão `mailto:`. Link real, sem lib externa —
 * por isso pode ser um componente de servidor (nenhum estado/JS no cliente).
 */
export function getContactHref(artist: Pick<Artist, "phone" | "email">) {
  // Invariante: assume que `artist.phone` nunca vem com o código de país
  // (DDI) já incluso — sempre prefixamos "55" nos dígitos extraídos. Se um
  // dado futuro vier com DDI embutido, o link do wa.me sai duplicado/errado.
  if (artist.phone) {
    const digits = artist.phone.replace(/\D/g, "");
    return `https://wa.me/55${digits}`;
  }
  return `mailto:${artist.email}`;
}

type ContactCtaProps = {
  artist: Pick<Artist, "phone" | "email">;
  className?: string;
  children?: ReactNode;
};

export function ContactCta({ artist, className, children }: ContactCtaProps) {
  const href = getContactHref(artist);
  const isExternal = href.startsWith("http");

  return (
    <a
      href={href}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
      className={className}
    >
      {children ?? "Entrar em contato"}
    </a>
  );
}
