"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Mensagem = {
  contato_id: number;
  created_at: string;
  nome: string;
  email: string;
  tipo: string;
  mensagem: string;
};

const TIPO_LABEL: Record<string, string> = {
  artista: "Artista",
  empresa: "Empresa",
  poder_publico: "Poder público",
  outro: "Outro",
};

/**
 * Caixa de mensagens de contato (VSD26-28). Só leitura -- `contato_mensagem`
 * não tem coluna de "lida"/"respondida" (fora de escopo, ver card) nem
 * envio de resposta por aqui. Expandir/recolher é só estado local de UI,
 * sem gravar nada.
 */
export function MensagensListPanel() {
  const [mensagens, setMensagens] = useState<Mensagem[] | null>(null);
  const [error, setError] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: queryError } = await supabase
          .from("contato_mensagem")
          .select("contato_id, created_at, nome, email, tipo, mensagem")
          .order("created_at", { ascending: false })
          .returns<Mensagem[]>();

        if (queryError) {
          console.error("Erro ao carregar mensagens de contato:", queryError);
          if (active) setError(true);
          return;
        }

        if (active) setMensagens(data ?? []);
      } catch (err) {
        console.error("Erro inesperado ao carregar mensagens de contato:", err);
        if (active) setError(true);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">
        Mensagens de contato
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Enviadas pelo formulário público de contato, mais recentes primeiro.
      </p>

      <div className="mt-6 space-y-3">
        {error ? (
          <p className="rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">
            Não foi possível carregar as mensagens agora. Tente recarregar a
            página.
          </p>
        ) : mensagens === null ? (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        ) : mensagens.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nenhuma mensagem recebida ainda.
          </p>
        ) : (
          mensagens.map((msg) => {
            const isExpanded = expandedId === msg.contato_id;
            return (
              <div
                key={msg.contato_id}
                className="rounded-2xl border border-border bg-card shadow-soft"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId(isExpanded ? null : msg.contato_id)
                  }
                  aria-expanded={isExpanded}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">
                      {msg.nome}{" "}
                      <span className="font-normal text-muted-foreground">
                        · {msg.email}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {TIPO_LABEL[msg.tipo] ?? msg.tipo} ·{" "}
                      {new Date(msg.created_at).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden />
                  ) : (
                    <ChevronDown className="h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden />
                  )}
                </button>
                {isExpanded && (
                  <p className="whitespace-pre-wrap border-t border-border px-5 py-4 text-sm text-foreground/80">
                    {msg.mensagem}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
