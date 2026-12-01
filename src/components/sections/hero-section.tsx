import Image from "next/image";
import Link from "next/link";
import { Map, Sparkles } from "lucide-react";

const categoryChips = [
  "Música",
  "Dança",
  "Teatro",
  "Artes Visuais",
  "Fotografia",
  "Artesanato",
  "Cultura Popular",
];

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-sky">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-2">
        <div className="flex flex-col items-start justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-1.5 text-xs font-semibold text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            Proposta de plataforma cultural · Piracicaba – SP
          </span>

          <h1 className="mt-6 font-heading text-[clamp(2.5rem,6vw,72px)] font-extrabold leading-[1.02] tracking-tight text-foreground">
            Encontre os <span className="text-gradient-river">talentos</span> de
            Piracicaba
          </h1>

          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Uma plataforma para descobrir artistas, divulgar talentos locais e
            conectar pessoas, empresas e oportunidades culturais.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/artistas"
              className="flex h-12 items-center justify-center rounded-full bg-gradient-river px-7 text-base font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
            >
              Encontrar Artistas
            </Link>
            <Link
              href="/cadastro"
              className="flex h-12 items-center justify-center rounded-full border border-border bg-white px-7 text-base font-semibold text-foreground transition-colors hover:bg-secondary/60"
            >
              Quero me Cadastrar
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap gap-2">
            {categoryChips.map((chip) => (
              <span
                key={chip}
                className="rounded-full border border-border bg-white px-4 py-1.5 text-sm text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {chip}
              </span>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-center">
          <div
            aria-hidden
            className="absolute -inset-6 -z-10 rounded-[3rem] bg-gradient-river opacity-10 blur-2xl"
          />

          <div className="relative w-full max-w-md animate-float">
            <Image
              src="/images/hero.jpg"
              alt="Ilustração de talentos culturais de Piracicaba"
              width={1200}
              height={1200}
              priority
              className="w-full rounded-[2.5rem] border border-border shadow-lift"
            />

            <div className="absolute bottom-4 left-4 hidden items-center gap-3 rounded-2xl border border-border bg-card/95 p-3 shadow-soft backdrop-blur sm:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white">
                <Map className="h-5 w-5" />
              </span>
              <div className="text-sm">
                <p className="font-heading font-bold text-foreground">
                  Mapa Cultural
                </p>
                <p className="text-muted-foreground">Artistas por região</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
