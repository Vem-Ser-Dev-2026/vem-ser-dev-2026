import Link from "next/link";
import { navLinks } from "@/data/nav-links";

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-ink text-ink-foreground">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-col gap-10 sm:flex-row sm:justify-between">
          <div className="max-w-sm">
            <p className="font-heading text-xl font-bold">Arte Piracicaba</p>
            <p className="mt-3 text-sm text-ink-foreground/80">
              Conectando Piracicaba aos seus talentos.
            </p>
            <p className="mt-4 text-xs text-ink-foreground/60">
              Projeto / solução sugerida para apresentação à Prefeitura de
              Piracicaba. Não possui vínculo oficial.
            </p>
          </div>

          <nav className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-foreground/60">
              Navegação
            </p>
            <ul className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-ink-foreground/80 transition-colors hover:text-ink-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-foreground/60">
              Acesso
            </p>
            <Link
              href="/sobre"
              className="text-sm text-ink-foreground/80 transition-colors hover:text-ink-foreground"
            >
              Área da Prefeitura (demo)
            </Link>
          </div>
        </div>

        <div className="mt-12 border-t border-ink-foreground/15 pt-6">
          <p className="text-xs text-ink-foreground/60">
            Dados fictícios — protótipo para demonstração
          </p>
        </div>
      </div>
    </footer>
  );
}
