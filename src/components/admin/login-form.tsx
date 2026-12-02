"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type SubmitStatus = "idle" | "loading" | "error";

const GENERIC_ERROR_MESSAGE = "E-mail ou senha incorretos.";

/**
 * Login da área administrativa (VSD26-26) -- reaproveita o mesmo
 * `auth.signInWithPassword` do Supabase Auth já usado no cadastro público
 * (`registration-form.tsx`), não é um sistema de autenticação separado. Não
 * existe "esqueci minha senha" nem link de cadastro aqui de propósito: quem
 * precisa de acesso administrativo já tem a conta criada manualmente (não é
 * um fluxo de self-service).
 */
export function AdminLoginForm() {
  const router = useRouter();
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [errorMessage, setErrorMessage] = useState(GENERIC_ERROR_MESSAGE);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (status === "loading") return;
    setStatus("loading");

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error("Erro no login administrativo:", error);
        setErrorMessage(GENERIC_ERROR_MESSAGE);
        setStatus("error");
        return;
      }

      // O layout de /admin (admin-guard.tsx) confere o papel de admin a
      // partir da sessão -- este redirect só leva pra lá, não decide nada.
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      console.error("Erro inesperado no login administrativo:", err);
      setErrorMessage(GENERIC_ERROR_MESSAGE);
      setStatus("error");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-sm space-y-5 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8"
    >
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
          autoComplete="username"
          className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="block text-sm font-medium text-foreground"
        >
          Senha
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="mt-1.5 w-full rounded-xl border border-input-border bg-background px-4 py-2.5 text-base text-foreground outline-none focus:border-primary"
        />
      </div>

      {status === "error" && (
        <p
          role="alert"
          className="rounded-xl bg-accent/10 px-4 py-3 text-sm font-medium text-accent"
        >
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className="flex h-12 w-full items-center justify-center rounded-full bg-gradient-river px-7 text-base font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
      >
        {status === "loading" ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
