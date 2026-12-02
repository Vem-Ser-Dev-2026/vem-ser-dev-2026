import type { Metadata } from "next";
import { AnnouncementBar } from "@/components/announcement-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { RegistrationForm } from "@/components/registration-form";

export const metadata: Metadata = {
  title: "Cadastro de artista | Arte Piracicaba",
  description:
    "Cadastre-se como artista cultural de Piracicaba e tenha seu perfil na plataforma.",
};

// Server Component: só monta layout/hero (card VSD26-13) -- o formulário
// inteiro (3 blocos do Golden Master + lógica de submit) é o único client
// component desta história, em `RegistrationForm`. Ver o comentário no topo
// de src/components/registration-form.tsx para a lista completa de
// decisões/gaps entre o Golden Master e o schema real.
export default function CadastroPage() {
  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main>
        <section className="bg-sky pt-12">
          <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
            <span className="inline-flex items-center rounded-full bg-secondary px-4 py-1.5 text-xs font-semibold text-primary">
              Cadastro de artista
            </span>
            <h1 className="mt-4 font-heading text-4xl font-bold text-foreground sm:text-5xl">
              Faça parte da plataforma
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
              Preencha os dados abaixo para criar seu perfil de artista.
              Depois de enviado, seu cadastro passa por análise antes de
              ficar visível publicamente.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
          <RegistrationForm />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
