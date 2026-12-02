"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { resolveSobreIcon } from "@/lib/sobre-icons";
import {
  SobreCardForm,
  type SobreCardFormValues,
} from "@/components/admin/sobre-card-form";

type SobreCard = {
  card_id: number;
  titulo: string;
  texto: string;
  icone: string;
  ordem: number;
};

async function fetchSobreCards(): Promise<SobreCard[] | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("sobre_card")
    .select("card_id, titulo, texto, icone, ordem")
    .order("ordem")
    .returns<SobreCard[]>();

  if (error) {
    console.error("Erro ao carregar cards de /sobre:", error);
    return null;
  }
  return data ?? [];
}

function cardToFormValues(card: SobreCard): SobreCardFormValues {
  return {
    titulo: card.titulo,
    texto: card.texto,
    icone: card.icone,
    ordem: card.ordem.toString(),
  };
}

/**
 * Gestão dos cards da página pública /sobre (ver 0006_sobre_cards.sql) --
 * antes hardcoded direto em `src/app/sobre/page.tsx`. Mesmo padrão de
 * lista + formulário de criar/editar + exclusão com confirmação inline dos
 * outros painéis (`BairrosPanel` / `EspacoCulturalForm`, VSD26-30): sem
 * `window.confirm`, que trava a aba.
 */
export function SobrePanel() {
  const [cards, setCards] = useState<SobreCard[] | null>(null);
  const [error, setError] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function run() {
      const data = await fetchSobreCards();
      if (!active) return;
      if (data === null) {
        setError(true);
        return;
      }
      setCards(data);
    }

    run();
    return () => {
      active = false;
    };
  }, []);

  async function refresh() {
    const data = await fetchSobreCards();
    if (data !== null) setCards(data);
  }

  async function handleSave(
    cardId: number | null,
    values: SobreCardFormValues,
  ): Promise<boolean> {
    const ordemParsed = Number(values.ordem.trim());
    const payload = {
      titulo: values.titulo.trim(),
      texto: values.texto.trim(),
      icone: values.icone,
      ordem: Number.isNaN(ordemParsed) ? 0 : ordemParsed,
    };

    const supabase = getSupabaseBrowserClient();
    const { error: writeError } = cardId
      ? await supabase.from("sobre_card").update(payload).eq("card_id", cardId)
      : await supabase.from("sobre_card").insert(payload);

    if (writeError) {
      console.error("Erro ao salvar card de /sobre:", writeError);
      return false;
    }

    setAdding(false);
    setEditingId(null);
    await refresh();
    return true;
  }

  async function handleDelete(cardId: number) {
    setDeleteError(null);
    const supabase = getSupabaseBrowserClient();
    const { error: deleteErrorResult } = await supabase
      .from("sobre_card")
      .delete()
      .eq("card_id", cardId);
    if (deleteErrorResult) {
      console.error("Erro ao excluir card de /sobre:", deleteErrorResult);
      setDeleteError("Não foi possível excluir.");
      return;
    }
    setDeletingId(null);
    await refresh();
  }

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">
        Sobre o Projeto
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Cards de conteúdo exibidos na página pública /sobre.
      </p>

      <div className="mt-6 space-y-4">
        {error ? (
          <p className="rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">
            Não foi possível carregar os cards agora.
          </p>
        ) : cards === null ? (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        ) : (
          <>
            {cards.length === 0 && !adding && (
              <p className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                Nenhum card cadastrado ainda.
              </p>
            )}

            {cards.map((card) => {
              if (editingId === card.card_id) {
                return (
                  <SobreCardForm
                    key={card.card_id}
                    initial={cardToFormValues(card)}
                    onSave={(values) => handleSave(card.card_id, values)}
                    onCancel={() => setEditingId(null)}
                  />
                );
              }

              if (deletingId === card.card_id) {
                return (
                  <div
                    key={card.card_id}
                    className="rounded-2xl border border-border bg-accent/5 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-foreground">
                        Excluir &quot;{card.titulo}&quot;?
                      </span>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => handleDelete(card.card_id)}
                          className="text-sm font-semibold text-accent hover:underline"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeletingId(null);
                            setDeleteError(null);
                          }}
                          className="text-sm font-medium text-muted-foreground hover:underline"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                    {deleteError && (
                      <p role="alert" className="mt-1 text-xs text-accent">
                        {deleteError}
                      </p>
                    )}
                  </div>
                );
              }

              const Icon = resolveSobreIcon(card.icone);
              return (
                <div
                  key={card.card_id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft"
                >
                  <button
                    type="button"
                    onClick={() => setEditingId(card.card_id)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-river text-white">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {card.titulo}{" "}
                        <span className="font-normal text-muted-foreground">
                          (ordem {card.ordem})
                        </span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {card.texto}
                      </p>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null);
                      setDeletingId(card.card_id);
                    }}
                    aria-label={`Excluir ${card.titulo}`}
                    className="flex-shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-accent"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              );
            })}

            {adding ? (
              <SobreCardForm
                onSave={(values) => handleSave(null, values)}
                onCancel={() => setAdding(false)}
              />
            ) : (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
              >
                <Plus className="h-4 w-4" aria-hidden />
                Novo card
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
