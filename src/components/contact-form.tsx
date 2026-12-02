"use client";

import { useRef, useState, type FormEvent } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type SubmitStatus = "idle" | "loading" | "success" | "error";

// Único client component da história VSD26-15 -- persiste no Supabase
// (tabela public.contato_mensagem, ver supabase/migrations/0002_contato.sql).
//
// Campos, tipos e validação (required nativo do HTML5) replicam o Golden
// Master (prefeideadev.lovable.app/contato) -- PRESERVE literal, inclusive o
// "tipo de solicitante" sendo só um campo de classificação (sem campos
// condicionais: trocar a opção não altera o resto do formulário, confirmado
// ao vivo no protótipo).
//
// REIMPLEMENT: o Golden Master usa só `placeholder` nos campos, sem
// `<label>` visível. Aqui cada campo tem `<label>` visível de verdade --
// melhoria de acessibilidade (placeholder desaparece ao digitar e não é
// substituto de label para leitor de tela), não um desvio arbitrário do
// protótipo.
//
// REIMPLEMENT: o Golden Master não tinha NENHUM feedback de sucesso/erro
// (era estático, sem persistência real). Agora que o envio é um insert real
// no Supabase, feedback inline de loading/sucesso/erro passa a ser
// necessário -- não é desvio do protótipo, é preencher uma lacuna que ele
// não tinha como ter.
export function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<SubmitStatus>("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Defesa em profundidade contra duplo-submit: o `disabled` do botão
    // (abaixo) depende do timing de render do React e não cobre, por
    // exemplo, Enter disparando submit nativo quase simultâneo a um clique.
    // `contato_mensagem` não tem constraint de unicidade -- sem esta guarda,
    // um duplo-submit viraria 2 linhas idênticas no banco sem detecção.
    if (status === "loading") return;

    setStatus("loading");

    const formData = new FormData(event.currentTarget);
    const nome = String(formData.get("nome") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const tipo = String(formData.get("tipo") ?? "artista");
    const mensagem = String(formData.get("mensagem") ?? "").trim();

    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from("contato_mensagem")
        .insert({ nome, email, tipo, mensagem });

      if (error) {
        // Segurança (Zangief vai conferir): nunca expor error.message/stack
        // técnico do Supabase na UI -- só mensagem genérica abaixo. O log
        // de console ajuda só quem está depurando localmente.
        console.error("Erro ao enviar mensagem de contato:", error);
        setStatus("error");
        return;
      }

      setStatus("success");
      formRef.current?.reset();
    } catch (err) {
      // Cobre, entre outros, o erro lançado por getSupabaseBrowserClient()
      // quando as env vars do Supabase ainda não estão configuradas.
      console.error("Erro inesperado ao enviar mensagem de contato:", err);
      setStatus("error");
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="space-y-5 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8"
    >
      <div>
        <label
          htmlFor="nome"
          className="block text-sm font-medium text-foreground"
        >
          Nome
        </label>
        <input
          id="nome"
          name="nome"
          type="text"
          required
          className="mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
        />
      </div>

      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-foreground"
        >
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
        />
      </div>

      <div>
        <label
          htmlFor="tipo"
          className="block text-sm font-medium text-foreground"
        >
          Tipo de solicitante
        </label>
        <select
          id="tipo"
          name="tipo"
          defaultValue="artista"
          className="mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
        >
          <option value="artista">Sou artista</option>
          <option value="empresa">Sou de empresa</option>
          <option value="poder_publico">Poder público</option>
          <option value="outro">Outro</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="mensagem"
          className="block text-sm font-medium text-foreground"
        >
          Mensagem
        </label>
        <textarea
          id="mensagem"
          name="mensagem"
          required
          rows={5}
          className="mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
        />
      </div>

      {status === "success" && (
        <p
          role="status"
          className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary"
        >
          Mensagem enviada! Obrigado pelo contato.
        </p>
      )}

      {status === "error" && (
        <p
          role="alert"
          className="rounded-xl bg-accent/10 px-4 py-3 text-sm font-medium text-accent"
        >
          Não foi possível enviar sua mensagem. Tente novamente.
        </p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className="flex h-12 w-full items-center justify-center rounded-full bg-gradient-river px-7 text-base font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
      >
        {status === "loading" ? "Enviando..." : "Enviar mensagem"}
      </button>
    </form>
  );
}
