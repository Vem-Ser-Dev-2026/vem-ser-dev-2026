import Link from "next/link";

const chain = ["Artistas", "Prefeitura", "População", "Empresas", "Eventos"];

export function ConnectionSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <div className="rounded-[2.5rem] bg-ink px-6 py-14 text-ink-foreground sm:px-12">
        <h2 className="max-w-3xl font-heading text-4xl font-bold sm:text-5xl">
          Mais do que um cadastro: uma conexão entre talento e oportunidade.
        </h2>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {chain.map((item, index) => (
            <div key={item} className="flex items-center gap-3">
              <span className="rounded-full border border-ink-foreground/20 bg-ink-foreground/10 px-4 py-2 text-sm font-semibold text-ink-foreground shadow-soft">
                {item}
              </span>
              {index < chain.length - 1 && (
                <span className="text-lg text-ink-foreground/60" aria-hidden>
                  ↔
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href="/mapa"
            className="flex h-12 items-center justify-center rounded-full bg-accent px-7 text-base font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
          >
            Explorar o Mapa Cultural
          </Link>
          <Link
            href="/sobre"
            className="flex h-12 items-center justify-center rounded-full border border-ink-foreground/40 bg-transparent px-7 text-base font-semibold text-ink-foreground transition-colors hover:bg-ink-foreground/10"
          >
            Ver painel da Prefeitura
          </Link>
        </div>
      </div>
    </section>
  );
}
