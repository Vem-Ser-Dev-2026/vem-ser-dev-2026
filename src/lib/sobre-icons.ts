import {
  Heart,
  Lightbulb,
  Rocket,
  Sparkles,
  Star,
  Target,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";

/**
 * Nomes de ícone lucide-react aceitos pelos cards de /sobre (VSD26-15 --
 * conteúdo movido para a tabela public.sobre_card). O valor salvo em
 * `sobre_card.icone` é só o texto do nome; este mapa é a ÚNICA fonte de
 * verdade de quais nomes existem -- tanto a página pública (lookup) quanto
 * o painel admin (opções do <select>) importam daqui para nunca ficarem
 * fora de sincronia.
 */
export const SOBRE_ICON_MAP: Record<string, LucideIcon> = {
  Target,
  Workflow,
  Rocket,
  Sparkles,
  Heart,
  Star,
  Users,
  Lightbulb,
};

export const SOBRE_ICON_NAMES = Object.keys(SOBRE_ICON_MAP);

export const SOBRE_ICON_FALLBACK = "Sparkles";

export function resolveSobreIcon(name: string): LucideIcon {
  return SOBRE_ICON_MAP[name] ?? SOBRE_ICON_MAP[SOBRE_ICON_FALLBACK];
}
