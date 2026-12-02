"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { AdminShell } from "@/components/admin/admin-shell";

type GuardStatus = "loading" | "unauthenticated" | "forbidden" | "authorized";

/**
 * Guarda de acesso de toda a área administrativa (VSD26-26). É só uma
 * camada de UX -- a proteção de dado real já existe na RLS do banco
 * (`is_admin()` nas policies `*_admin_all`), então mesmo que este guard
 * tivesse um bug, nenhuma linha sensível seria lida/alterada por quem não é
 * admin: a query ao banco simplesmente não retornaria nada.
 *
 * Usa `getUser()` (não `getSession()`) de propósito: `getUser()` revalida o
 * token contra o servidor do Supabase Auth em vez de só decodificar o JWT
 * local, que é a recomendação do próprio Supabase para decisão de
 * autorização (não para leitura de estado de UI onde performance importa
 * mais que a garantia extra).
 */
export function AdminGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<GuardStatus>("loading");
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function check() {
      let supabase;
      try {
        supabase = getSupabaseBrowserClient();
      } catch (err) {
        console.error("Supabase não configurado:", err);
        if (active) setStatus("unauthenticated");
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        if (active) setStatus("unauthenticated");
        return;
      }
      if (active) setEmail(user.email ?? null);

      const { data: isAdmin, error } = await supabase.rpc("is_admin", {
        p_usuario_id: user.id,
      });

      if (error) {
        console.error("Erro ao verificar papel de admin:", error);
        if (active) setStatus("forbidden");
        return;
      }

      if (active) setStatus(isAdmin ? "authorized" : "forbidden");
    }

    check();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/admin/login");
    }
  }, [status, router]);

  if (status === "loading" || status === "unauthenticated") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-secondary/30">
        <p className="text-sm text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  if (status === "forbidden") {
    return <ForbiddenScreen />;
  }

  return <AdminShell email={email}>{children}</AdminShell>;
}

function ForbiddenScreen() {
  const router = useRouter();

  async function handleSignOut() {
    try {
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut();
    } catch (err) {
      console.error("Erro ao sair:", err);
    }
    router.replace("/admin/login");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-secondary/30 px-4 text-center">
      <h1 className="font-heading text-2xl font-bold text-foreground">
        Acesso restrito
      </h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        Sua conta está autenticada, mas não tem permissão de administrador
        nesta plataforma.
      </p>
      <button
        type="button"
        onClick={handleSignOut}
        className="flex h-11 items-center justify-center rounded-full border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/60"
      >
        Sair
      </button>
    </div>
  );
}
