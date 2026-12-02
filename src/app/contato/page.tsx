import type { Metadata } from "next";
import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = {
  title: "Contato | Arte Piracicaba",
  description: "Dúvidas, sugestões ou interesse em parceria.",
};

// Server Component: só o formulário em si (`ContactForm`) é client component
// (card VSD26-15) -- precisa de estado para loading/sucesso/erro do insert
// no Supabase.
//
// Fidelidade ao Golden Master (prefeideadev.lovable.app/contato):
// REIMPLEMENT: os 2 cards da sidebar ("E-mail"/"Resposta") no Golden Master
// têm ícone (mail/message-square); removidos aqui por simplicidade -- mesma
// informação, sem ícone redundante ao título do card.
// MELHORIA_PROPOSTA: o texto do card "Resposta" foi estendido ("Contatos
// ilustrativos do protótipo." -> frase mais longa) só para deixar explícito
// ao leitor que o dado é ilustrativo/fictício, não um SLA real.
export default function ContatoPage() {
  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main>
        <section className="bg-sky pt-12">
          <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
            <span className="inline-flex items-center rounded-full bg-secondary px-4 py-1.5 text-xs font-semibold text-primary">
              Contato
            </span>
            <h1 className="mt-4 font-heading text-4xl font-bold text-foreground sm:text-5xl">
              Fale com a equipe do projeto
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
              Dúvidas, sugestões ou interesse em parceria.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-8 md:grid-cols-[1fr_300px]">
            <ContactForm />

            <aside className="space-y-6">
              <div className="rounded-3xl border border-border bg-card p-6 shadow-soft">
                <h2 className="font-heading text-lg font-bold text-foreground">
                  E-mail
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  contato@artepiracicaba.exemplo
                </p>
              </div>

              <div className="rounded-3xl border border-border bg-card p-6 shadow-soft">
                <h2 className="font-heading text-lg font-bold text-foreground">
                  Resposta
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Contatos ilustrativos do protótipo. Em produção, a equipe
                  responde em até alguns dias úteis.
                </p>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
