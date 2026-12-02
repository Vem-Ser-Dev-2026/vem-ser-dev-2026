import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Client Supabase para uso no NAVEGADOR (componentes "use client"), usado
 * hoje só pelo formulário de /contato (VSD26-15).
 *
 * As env vars abaixo PRECISAM existir em tempo de execução para o insert
 * funcionar de verdade:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY
 *
 * Nesta sessão de desenvolvimento elas AINDA NÃO estão configuradas em
 * `.env.local` nem nas env vars do projeto na Vercel -- isso é esperado e
 * cabe ao Fábio configurar depois (ver supabase/README.md), não é bug desta
 * implementação.
 *
 * Por que isso NÃO quebra `npm run build`: o client só é construído dentro
 * desta função, chamada em tempo de execução pelo handler de submit do
 * formulário (clique do usuário no navegador) -- nunca no module scope
 * durante o build/SSR. Se as env vars não existirem, a função lança um erro
 * só quando for efetivamente chamada (em runtime), e o `contact-form.tsx`
 * captura esse erro e mostra a mensagem genérica de falha ao usuário, sem
 * nunca expor este texto/stack técnico na UI.
 */
let cachedClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient {
  if (cachedClient) {
    return cachedClient;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Supabase não configurado: defina NEXT_PUBLIC_SUPABASE_URL e " +
        "NEXT_PUBLIC_SUPABASE_ANON_KEY em .env.local (ver supabase/README.md)."
    );
  }

  cachedClient = createClient(url, anonKey);
  return cachedClient;
}
