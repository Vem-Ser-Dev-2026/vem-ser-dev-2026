"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import {
  CalendarDays,
  ExternalLink,
  Home,
  Info,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Tags,
  Users,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const ADMIN_NAV = [
  { label: "Painel", href: "/admin", icon: LayoutDashboard },
  { label: "Artistas", href: "/admin/artistas", icon: Users },
  { label: "Mensagens", href: "/admin/mensagens", icon: Mail },
  { label: "Categorias", href: "/admin/categorias", icon: Tags },
  { label: "Bairros", href: "/admin/bairros", icon: MapPin },
  { label: "Eventos", href: "/admin/eventos", icon: CalendarDays },
  { label: "Página Sobre", href: "/admin/sobre", icon: Info },
  { label: "Página Inicial", href: "/admin/home", icon: Home },
];

type AdminShellProps = {
  email: string | null;
  children: ReactNode;
};

/**
 * Casca visual da área administrativa: navegação lateral (desktop) / em
 * linha (mobile) + conteúdo. Reaproveita os mesmos tokens de cor/tipografia
 * do design system público (`--color-*` em globals.css) -- não é um visual
 * novo, é a mesma identidade do site aplicada a um layout de "aplicação"
 * (sidebar) em vez de "página de conteúdo" (header + main + footer).
 */
export function AdminShell({ email, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    try {
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut();
    } catch (err) {
      console.error("Erro ao sair da área administrativa:", err);
    }
    router.replace("/admin/login");
  }

  return (
    <div className="flex min-h-screen bg-secondary/30">
      <aside className="hidden w-60 flex-shrink-0 flex-col border-r border-border bg-card p-4 lg:flex">
        <Link
          href="/admin"
          className="mb-6 px-2 font-heading text-base font-bold text-foreground"
        >
          Admin <span className="text-gradient-river">Arte Piracicaba</span>
        </Link>

        <nav className="flex flex-1 flex-col gap-1">
          {ADMIN_NAV.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/admin" && pathname?.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-secondary text-foreground"
                    : "text-foreground/70 hover:bg-secondary/60 hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-border pt-4">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/70 hover:bg-secondary/60 hover:text-foreground"
          >
            <ExternalLink className="h-4 w-4" aria-hidden />
            Ver site
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-foreground/70 hover:bg-secondary/60 hover:text-foreground"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Sair
          </button>
          {email ? (
            <p className="truncate px-3 pt-1 text-xs text-muted-foreground">
              {email}
            </p>
          ) : null}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3 lg:hidden">
          <Link
            href="/admin"
            className="font-heading text-base font-bold text-foreground"
          >
            Admin
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="text-sm font-medium text-foreground/70"
          >
            Sair
          </button>
        </header>

        {/* Nav mobile simplificada: links em linha, sem menu hambúrguer --
            uso esperado desta área é majoritariamente em desktop. */}
        <nav className="flex gap-1 overflow-x-auto border-b border-border bg-card px-4 py-2 lg:hidden">
          {ADMIN_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium text-foreground/70 hover:bg-secondary/60"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
