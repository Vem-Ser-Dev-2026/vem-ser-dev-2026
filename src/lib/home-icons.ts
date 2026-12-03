import {
  Building2,
  CircleCheck,
  Handshake,
  Heart,
  Landmark,
  Lightbulb,
  MapPin,
  Mic,
  Music,
  Palette,
  Rocket,
  Search,
  Shield,
  Sparkles,
  Star,
  Target,
  UserPlus,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";

/**
 * Nomes de ícone lucide-react aceitos pelas seções estáticas da home
 * ("Como Funciona" e "Benefícios" -- ver
 * supabase/migrations/0008_home_content.sql). Mesma convenção de
 * src/lib/sobre-icons.ts: o banco guarda só o nome do ícone
 * (`home_how_it_works_step.icone` / `home_benefit.icone`); este mapa é a
 * ÚNICA fonte de verdade de quais nomes existem -- tanto as seções públicas
 * (lookup) quanto o painel admin (opções do <select>) importam daqui para
 * nunca ficarem fora de sincronia.
 *
 * Um único mapa cobre as duas seções (dá mais liberdade ao admin -- qualquer
 * ícone serve tanto em "Como Funciona" quanto em "Benefícios"); o fallback
 * usado em cada seção é diferente porque o valor padrão de cada coluna no
 * banco também é diferente (ver migration).
 */
export const HOME_ICON_MAP: Record<string, LucideIcon> = {
  UserPlus,
  Shield,
  CircleCheck,
  Search,
  Handshake,
  Music,
  Landmark,
  Users,
  Building2,
  Sparkles,
  Star,
  Heart,
  Lightbulb,
  Rocket,
  Target,
  Workflow,
  MapPin,
  Mic,
  Palette,
};

export const HOME_ICON_NAMES = Object.keys(HOME_ICON_MAP);

export const HOME_HOW_IT_WORKS_ICON_FALLBACK = "UserPlus";
export const HOME_BENEFIT_ICON_FALLBACK = "Sparkles";

export function resolveHomeIcon(name: string, fallback: string): LucideIcon {
  return HOME_ICON_MAP[name] ?? HOME_ICON_MAP[fallback] ?? Sparkles;
}
