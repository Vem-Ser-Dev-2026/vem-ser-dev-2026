import type { Metadata } from "next";
import { SobreContent } from "@/components/sobre-content";

export const metadata: Metadata = {
  title: "Sobre o Projeto | Arte Piracicaba",
  description:
    "Arte Piracicaba é uma solução sugerida para apresentação à Prefeitura de Piracicaba.",
};

// Server Component "casca" (card VSD26-15, revisão: conteúdo movido para
// public.sobre_card) -- existe só para manter o `metadata` acima, que um
// Client Component não pode exportar. Todo o corpo real da página (busca
// no Supabase, ícones, hero, CTAs) está em `SobreContent`.
export default function SobrePage() {
  return <SobreContent />;
}
