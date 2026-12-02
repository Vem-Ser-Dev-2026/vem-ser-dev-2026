-- =============================================================================
-- VSD26-15 -- Mensagens do formulario de contato (/contato)
--
-- Reaproveita o schema `public` criado pela 0001_init_cadastro_artista.sql
-- (incluindo a funcao `public.is_admin(uuid)`, ja definida la -- NAO
-- redefinida aqui). Esta migration so ADICIONA a tabela abaixo; nada da 0001
-- e alterado.
--
-- Cada desvio esta marcado inline como (mesma convencao da 0001):
--   PRESERVE            -> estrutura identica a intencao do card/Golden Master
--   REIMPLEMENT         -> mesma intencao, implementacao diferente por
--                          limitacao/particularidade tecnica do Postgres/Supabase
--   MELHORIA_PROPOSTA   -> extensao fora do escopo literal do card, decidida
--                          aqui por necessidade de consistencia, sinalizada
--                          para revisao humana
--
-- Diferenca importante em relacao a `artista` (0001): la existe o conceito
-- de "linha aprovada e publica" (view `public.artista_publico`). Aqui NAO
-- existe nenhuma leitura publica -- uma mensagem de contato e 100% privada
-- depois de enviada, inclusive para quem a enviou (nao e uma "caixa de
-- mensagens enviadas" do remetente, e um formulario ponto a ponto com a
-- equipe do projeto). Isso e deliberado, confirmado no card VSD26-15, nao
-- inventado aqui.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- contato_mensagem
-- PRESERVE: campos conferidos no card/Golden Master (nome, e-mail, tipo de
-- solicitante, mensagem) -- todos obrigatorios, exatamente como o formulario
-- exige via HTML5 `required`.
-- REIMPLEMENT: o "tipo de solicitante" do formulario (select com 4 opcoes em
-- portugues/com espaco: "Sou artista", "Sou de empresa", "Poder publico",
-- "Outro") e persistido aqui como `text` com CHECK em 4 slugs estaveis
-- (artista/empresa/poder_publico/outro) -- mais seguro para query/relatorio
-- do que gravar o rotulo de UI cru. O componente do formulario
-- (`src/components/contact-form.tsx`) e quem faz esse mapeamento rotulo ->
-- slug via o atributo `value` de cada `<option>`.
-- MELHORIA_PROPOSTA: RLS habilitado aqui desde o primeiro dia (mesma pratica
-- da 0001 para toda tabela do schema public), mesmo o card nao exigindo RLS
-- explicitamente -- boa pratica padrao do Supabase (o linter do projeto
-- sinaliza qualquer tabela public sem RLS).
-- -----------------------------------------------------------------------------
create table public.contato_mensagem (
  contato_id  bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  nome        text not null,
  email       text not null,
  tipo        text not null check (tipo in ('artista', 'empresa', 'poder_publico', 'outro')),
  mensagem    text not null
);

comment on table public.contato_mensagem is
  'Mensagens enviadas pelo formulario publico de /contato (VSD26-15). 100% privado: ninguem alem de admin (public.is_admin) pode ler/atualizar/excluir. Qualquer um (anon ou authenticated) pode inserir, mas nao reler depois -- nao e caixa de mensagens enviadas do remetente, por design.';

comment on column public.contato_mensagem.tipo is
  'Slug estavel do "tipo de solicitante" escolhido no formulario: artista | empresa | poder_publico | outro. Ver o <select> em src/components/contact-form.tsx para o rotulo de UI de cada valor.';

alter table public.contato_mensagem enable row level security;


-- -----------------------------------------------------------------------------
-- INSERT: publico, por design -- e um formulario de contato aberto a
-- qualquer visitante do site, sem exigir login. `with check (true)` libera
-- qualquer linha de insert; os valores em si ja sao restritos pelos NOT NULL
-- e pelo CHECK de `tipo` acima, nao pela policy.
--
-- Deliberadamente NAO existe policy de SELECT publica -- mesmo que o client
-- peca `.select()` junto do insert, o Supabase/PostgREST so devolveria a
-- linha se alguma policy de SELECT liberasse, o que nao e o caso aqui. Isso
-- e intencional: ninguem alem de admin consegue reler mensagens de contato,
-- nem mesmo quem acabou de enviar a sua.
-- -----------------------------------------------------------------------------
create policy "contato_mensagem_insert_public" on public.contato_mensagem
  for insert
  to anon, authenticated
  with check (true);


-- -----------------------------------------------------------------------------
-- SELECT/UPDATE/DELETE: so admin. Reaproveita `public.is_admin(uuid)`,
-- definida na 0001 (ja com EXECUTE restrito a `authenticated`, enumeracao de
-- admin ja fechada la) -- NAO redefinida nesta migration.
-- -----------------------------------------------------------------------------
create policy "contato_mensagem_admin_all" on public.contato_mensagem
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));
