"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/admin/status-badge";

type ArtistaRow = {
  artista_id: number;
  nome_artistico: string;
  tipo_agente: string;
  status: string;
  bairro: { nome: string } | null;
};

const STATUS_FILTERS = [
  { value: "todos", label: "Todos" },
  { value: "pendente", label: "Pendentes" },
  { value: "aprovado", label: "Aprovados" },
  { value: "reprovado", label: "Reprovados" },
] as const;

/**
 * Lista de artistas (VSD26-27). Traz todas as linhas de uma vez -- volume
 * esperado (cadastros de uma cidade) não justifica paginação/infinite
 * scroll nesta primeira versão; filtro de status e busca por nome são só
 * client-side sobre o array já carregado.
 */
export function ArtistasListPanel() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") ?? "todos";

  const [artistas, setArtistas] = useState<ArtistaRow[] | null>(null);
  const [error, setError] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: queryError } = await supabase
          .from("artista")
          .select("artista_id, nome_artistico, tipo_agente, status, bairro(nome)")
          .order("artista_id", { ascending: false })
          .returns<ArtistaRow[]>();

        if (queryError) {
          console.error("Erro ao carregar artistas:", queryError);
          if (active) setError(true);
          return;
        }

        if (active) setArtistas(data ?? []);
      } catch (err) {
        console.error("Erro inesperado ao carregar artistas:", err);
        if (active) setError(true);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    if (!artistas) return [];
    const term = search.trim().toLowerCase();
    return artistas.filter((artista) => {
      const matchesStatus =
        statusFilter === "todos" || artista.status === statusFilter;
      const matchesSearch =
        term === "" || artista.nome_artistico.toLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });
  }, [artistas, statusFilter, search]);

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">
        Artistas
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Aprove, reprove e consulte os cadastros enviados.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setStatusFilter(option.value)}
              aria-pressed={statusFilter === option.value}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                statusFilter === option.value
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:border-primary hover:text-primary"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nome..."
            aria-label="Buscar artista pelo nome"
            className="h-10 w-56 rounded-full border border-input-border bg-background pl-10 pr-4 text-sm text-foreground outline-none focus:border-primary"
          />
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
        {error ? (
          <p className="p-6 text-sm text-accent">
            Não foi possível carregar a lista agora. Tente recarregar a
            página.
          </p>
        ) : artistas === null ? (
          <p className="p-6 text-sm text-muted-foreground">Carregando...</p>
        ) : filtered.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">
            Nenhum artista encontrado com esses filtros.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-semibold">Nome artístico</th>
                <th className="px-5 py-3 font-semibold">Tipo</th>
                <th className="px-5 py-3 font-semibold">Bairro</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((artista) => (
                <tr
                  key={artista.artista_id}
                  className="border-b border-border last:border-0"
                >
                  <td className="px-5 py-3 font-medium text-foreground">
                    {artista.nome_artistico}
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {artista.tipo_agente === "pessoa_fisica"
                      ? "Pessoa física"
                      : "Pessoa jurídica"}
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {artista.bairro?.nome ?? "–"}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={artista.status} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link
                      href={`/admin/artistas/${artista.artista_id}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      Ver
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
