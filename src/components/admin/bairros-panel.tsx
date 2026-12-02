"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { EditableNameRow } from "@/components/admin/editable-name-row";
import {
  EspacoCulturalForm,
  type EspacoFormValues,
} from "@/components/admin/espaco-cultural-form";

type EspacoCultural = {
  espaco_id: number;
  nome: string;
  natureza: string | null;
  tipo_espaco: string | null;
  endereco: string | null;
  capacidade: number | null;
  latitude: number | null;
  longitude: number | null;
};

type Bairro = {
  bairro_id: number;
  nome: string;
  latitude: number | null;
  longitude: number | null;
  espaco_cultural: EspacoCultural[];
};

async function fetchBairros(): Promise<Bairro[] | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("bairro")
    .select(
      "bairro_id, nome, latitude, longitude, espaco_cultural(espaco_id, nome, natureza, tipo_espaco, endereco, capacidade, latitude, longitude)",
    )
    .order("nome")
    .returns<Bairro[]>();

  if (error) {
    console.error("Erro ao carregar bairros:", error);
    return null;
  }
  return data ?? [];
}

// Achado do gate de segurança (nit): `Number("")` já cai no `null` acima,
// mas um valor não numérico que escape do `type="number"` do navegador
// (ex. colar texto) virava `NaN` silenciosamente -- aqui também vira
// `null` explícito em vez de deixar `NaN` seguir pro Supabase.
function toNullableNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isNaN(parsed) ? null : parsed;
}

function espacoToFormValues(espaco: EspacoCultural): EspacoFormValues {
  return {
    nome: espaco.nome,
    natureza: espaco.natureza ?? "",
    tipo_espaco: espaco.tipo_espaco ?? "",
    endereco: espaco.endereco ?? "",
    capacidade: espaco.capacidade?.toString() ?? "",
    latitude: espaco.latitude?.toString() ?? "",
    longitude: espaco.longitude?.toString() ?? "",
  };
}

/**
 * Geolocalização real de bairros e espaços culturais (VSD26-30) -- distinta
 * do mapa ilustrativo público em /mapa (coordenadas fictícias fixas no
 * código daquela tela, não lidas daqui).
 */
export function BairrosPanel() {
  const [bairros, setBairros] = useState<Bairro[] | null>(null);
  const [error, setError] = useState(false);
  const [novoBairro, setNovoBairro] = useState("");
  const [addingBairro, setAddingBairro] = useState(false);
  const [bairroError, setBairroError] = useState<string | null>(null);
  const [addingEspacoFor, setAddingEspacoFor] = useState<number | null>(null);
  const [editingEspacoId, setEditingEspacoId] = useState<number | null>(null);
  const [deletingEspacoId, setDeletingEspacoId] = useState<number | null>(
    null,
  );
  const [espacoDeleteError, setEspacoDeleteError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let active = true;

    async function run() {
      const data = await fetchBairros();
      if (!active) return;
      if (data === null) {
        setError(true);
        return;
      }
      setBairros(data);
    }

    run();
    return () => {
      active = false;
    };
  }, []);

  async function refresh() {
    const data = await fetchBairros();
    if (data !== null) setBairros(data);
  }

  async function handleAddBairro() {
    const nome = novoBairro.trim();
    if (nome === "" || addingBairro) return;
    setAddingBairro(true);
    setBairroError(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: insertError } = await supabase
        .from("bairro")
        .insert({ nome });
      if (insertError) {
        console.error("Erro ao criar bairro:", insertError);
        setBairroError(
          "Não foi possível criar -- talvez já exista um bairro com esse nome.",
        );
      } else {
        setNovoBairro("");
        await refresh();
      }
    } finally {
      setAddingBairro(false);
    }
  }

  async function handleRenameBairro(bairroId: number, nome: string) {
    const supabase = getSupabaseBrowserClient();
    const { error: updateError } = await supabase
      .from("bairro")
      .update({ nome })
      .eq("bairro_id", bairroId);
    if (updateError) {
      console.error("Erro ao renomear bairro:", updateError);
      return false;
    }
    await refresh();
    return true;
  }

  async function handleDeleteBairro(bairroId: number) {
    const supabase = getSupabaseBrowserClient();
    const { error: deleteError } = await supabase
      .from("bairro")
      .delete()
      .eq("bairro_id", bairroId);
    if (deleteError) {
      console.error("Erro ao excluir bairro:", deleteError);
      return false;
    }
    await refresh();
    return true;
  }

  async function handleSaveEspaco(
    bairroId: number,
    espacoId: number | null,
    values: EspacoFormValues,
  ): Promise<boolean> {
    const supabase = getSupabaseBrowserClient();
    const payload = {
      nome: values.nome.trim(),
      natureza: values.natureza.trim() || null,
      tipo_espaco: values.tipo_espaco.trim() || null,
      endereco: values.endereco.trim() || null,
      capacidade: toNullableNumber(values.capacidade),
      latitude: toNullableNumber(values.latitude),
      longitude: toNullableNumber(values.longitude),
    };

    const { error: writeError } = espacoId
      ? await supabase
          .from("espaco_cultural")
          .update(payload)
          .eq("espaco_id", espacoId)
      : await supabase
          .from("espaco_cultural")
          .insert({ ...payload, bairro_id: bairroId });

    if (writeError) {
      console.error("Erro ao salvar espaço cultural:", writeError);
      return false;
    }

    setAddingEspacoFor(null);
    setEditingEspacoId(null);
    await refresh();
    return true;
  }

  async function handleDeleteEspaco(espacoId: number) {
    setEspacoDeleteError(null);
    const supabase = getSupabaseBrowserClient();
    const { error: deleteError } = await supabase
      .from("espaco_cultural")
      .delete()
      .eq("espaco_id", espacoId);
    if (deleteError) {
      console.error("Erro ao excluir espaço cultural:", deleteError);
      // Mantém a caixa de confirmação aberta (não limpa deletingEspacoId)
      // pra mostrar o erro no lugar certo, em vez de fechar silenciosamente
      // como antes -- achado do gate de testes (Ken).
      setEspacoDeleteError("Não foi possível excluir.");
      return;
    }
    setDeletingEspacoId(null);
    await refresh();
  }

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">
        Bairros e espaços culturais
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Geolocalização real da cidade -- distinta do mapa ilustrativo público.
      </p>

      <div className="mt-6 flex gap-2">
        <input
          type="text"
          value={novoBairro}
          onChange={(event) => setNovoBairro(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") handleAddBairro();
          }}
          placeholder="Nome do novo bairro"
          aria-label="Nome do novo bairro"
          className="h-10 w-full max-w-sm rounded-full border border-input-border bg-background px-4 text-sm text-foreground outline-none focus:border-primary"
        />
        <button
          type="button"
          onClick={handleAddBairro}
          disabled={novoBairro.trim() === "" || addingBairro}
          className="flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Bairro
        </button>
      </div>
      {bairroError && (
        <p role="alert" className="mt-2 text-sm text-accent">
          {bairroError}
        </p>
      )}

      <div className="mt-6 space-y-4">
        {error ? (
          <p className="rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">
            Não foi possível carregar os bairros agora.
          </p>
        ) : bairros === null ? (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        ) : bairros.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nenhum bairro cadastrado ainda.
          </p>
        ) : (
          bairros.map((bairro) => (
            <div
              key={bairro.bairro_id}
              className="rounded-2xl border border-border bg-card p-4 shadow-soft"
            >
              <EditableNameRow
                name={bairro.nome}
                onRename={(nome) =>
                  handleRenameBairro(bairro.bairro_id, nome)
                }
                onDelete={() => handleDeleteBairro(bairro.bairro_id)}
              />

              <div className="ml-4 mt-2 space-y-2 border-l border-border pl-4">
                {bairro.espaco_cultural.map((espaco) =>
                  editingEspacoId === espaco.espaco_id ? (
                    <EspacoCulturalForm
                      key={espaco.espaco_id}
                      initial={espacoToFormValues(espaco)}
                      onSave={(values) =>
                        handleSaveEspaco(
                          bairro.bairro_id,
                          espaco.espaco_id,
                          values,
                        )
                      }
                      onCancel={() => setEditingEspacoId(null)}
                    />
                  ) : deletingEspacoId === espaco.espaco_id ? (
                    <div
                      key={espaco.espaco_id}
                      className="rounded-xl bg-accent/5 px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm text-foreground">
                          Excluir &quot;{espaco.nome}&quot;?
                        </span>
                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteEspaco(espaco.espaco_id)
                            }
                            className="text-sm font-semibold text-accent hover:underline"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeletingEspacoId(null);
                              setEspacoDeleteError(null);
                            }}
                            className="text-sm font-medium text-muted-foreground hover:underline"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                      {espacoDeleteError && (
                        <p role="alert" className="mt-1 text-xs text-accent">
                          {espacoDeleteError}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div
                      key={espaco.espaco_id}
                      className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 hover:bg-secondary/40"
                    >
                      <button
                        type="button"
                        onClick={() => setEditingEspacoId(espaco.espaco_id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-sm text-foreground">
                          {espaco.nome}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {[espaco.tipo_espaco, espaco.endereco]
                            .filter(Boolean)
                            .join(" · ") || "Sem detalhes adicionais"}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEspacoDeleteError(null);
                          setDeletingEspacoId(espaco.espaco_id);
                        }}
                        aria-label={`Excluir ${espaco.nome}`}
                        className="flex-shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-accent"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                  ),
                )}

                {addingEspacoFor === bairro.bairro_id ? (
                  <EspacoCulturalForm
                    onSave={(values) =>
                      handleSaveEspaco(bairro.bairro_id, null, values)
                    }
                    onCancel={() => setAddingEspacoFor(null)}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setAddingEspacoFor(bairro.bairro_id)}
                    className="flex items-center gap-1 px-3 py-2 text-xs font-semibold text-primary hover:underline"
                  >
                    <Plus className="h-3 w-3" aria-hidden />
                    Novo espaço cultural
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
