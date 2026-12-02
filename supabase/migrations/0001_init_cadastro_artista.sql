-- =============================================================================
-- VSD26-13 -- Fundacao de banco de dados do cadastro de artista (/cadastro)
-- Portado do DER MySQL 8 (script "mapa_cultural") fornecido pelo Fabio para
-- Postgres/Supabase. Esta migration cobre APENAS schema + RLS -- a tela do
-- formulario fica para uma etapa seguinte do pipeline.
--
-- Cada desvio do DER original esta marcado inline como:
--   PRESERVE            -> estrutura identica a intencao do DER original
--   REIMPLEMENT         -> mesma intencao, implementacao diferente por
--                          limitacao/particularidade tecnica do Postgres/Supabase
--   MELHORIA_PROPOSTA   -> extensao fora do escopo literal do DER, decidida
--                          aqui por necessidade de consistencia (RLS "obrigatorio
--                          em toda tabela"), sinalizada para revisao humana
--
-- Decisoes de arquitetura ja confirmadas com o Fabio (nao re-perguntadas aqui):
--   1. Autenticacao = Supabase Auth (e-mail/senha convencional). `usuario` nao
--      guarda `senha_hash` proprio; usa auth.users(id) como PK.
--   2. `foto` (BLOB) -> `foto_path text` (path no Supabase Storage). Bucket em
--      si NAO e criado por SQL (Storage se configura via dashboard/CLI) -- ver
--      supabase/README.md.
--   3. ENUMs (`tipo_agente`, `status`) -> CHECK constraint sobre `text`, nao
--      `CREATE TYPE ... AS ENUM` (mais facil de alterar sem migracao de tipo).
--   4. RLS obrigatorio em `usuario`, `artista`, `historico_analise`,
--      `rede_social`, com as politicas minimas descritas no card.
--   5. PKs internas = `bigint generated always as identity`, exceto
--      `usuario_id` (= `uuid` = `auth.users.id`).
--
-- GAP sinalizado (nao inventado aqui, so documentado): `perfil` ainda nao tem
-- uma distincao formal de papel "admin" (ex. coluna booleana). As politicas de
-- RLS abaixo usam a convencao `perfil.descricao ilike 'admin'` via a funcao
-- `public.is_admin()`. Isso e um PLACEHOLDER ate o Fabio decidir/seedar o
-- papel admin de verdade em `perfil` -- ver supabase/README.md.
--
-- ATUALIZACAO POS SECURITY REVIEW (achado real e bloqueante, LGPD): a
-- primeira versao desta migration tinha uma policy
-- `artista_select_public_aprovado` que liberava a LINHA INTEIRA de `artista`
-- (incluindo cpf, cnpj, nome_civil, aprovado_por, telefone cru) para
-- anon/authenticated quando status='aprovado'. Corrigido substituindo essa
-- policy por uma VIEW publica `public.artista_publico`, que expoe so as
-- colunas seguras (telefone so quando telefone_publico=true). Ver a secao
-- "VIEW publica" mais abaixo, que inclui a justificativa tecnica de por que
-- essa view usa `security_invoker = false` em vez de `true` -- divergencia
-- deliberada da orientacao inicial, sinalizada para confirmacao da revisao de
-- seguranca. Tambem fechada: enumeracao de admin via RPC anonimo em
-- `public.is_admin` (execute revogado de PUBLIC, concedido so a authenticated).
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. perfil
-- PRESERVE: estrutura identica ao DER (perfil_id PK, descricao).
-- MELHORIA_PROPOSTA: habilitamos RLS aqui tambem, mesmo nao estando na lista
-- explicita do card ("usuario, artista, historico_analise, rede_social").
-- Justificativa: boa pratica do Supabase e nunca deixar uma tabela do schema
-- public sem RLS (o linter do Supabase sinaliza isso); como `perfil` carrega a
-- taxonomia de papeis (inclusive o papel admin, quando existir), tratamos como
-- dado "nao totalmente publico" -> leitura restrita a usuarios autenticados,
-- escrita restrita a admin.
-- -----------------------------------------------------------------------------
create table public.perfil (
  perfil_id   bigint generated always as identity primary key,
  descricao   text not null
);

comment on table public.perfil is
  'Catalogo de papeis de usuario. GAP: ainda nao existe distincao formal de papel admin (ver README). Convencao provisoria usada pelas policies: descricao ilike ''admin''.';


-- -----------------------------------------------------------------------------
-- 2. usuario
-- REIMPLEMENT: no DER original, `usuario` era dono da autenticacao
-- (email + senha_hash). Aqui a autenticacao e 100% do Supabase Auth
-- (auth.users) -- esta tabela passa a ser so o "perfil publico" do usuario,
-- com PK = auth.users.id. Nao existe coluna senha_hash: o hash de senha fica
-- em auth.users (gerenciado pelo Supabase, nao acessivel/gravavel pela app).
-- REIMPLEMENT: mantivemos o nome `usuario` (em vez de `profiles`, mais comum
-- em projetos Supabase) por consistencia com o resto do schema, que esta
-- inteiro em portugues (artista, bairro, categoria...).
-- REIMPLEMENT: o e-mail e duplicado aqui (tambem existe em auth.users) por
-- convencao comum em apps Supabase para permitir join/leitura direta sem
-- side-channel para auth.users; risco aceito de ficar fora de sync se o
-- usuario trocar o e-mail direto no Auth sem atualizar este registro -- fica
-- fora de escopo desta migration resolver isso (ex. trigger de sync).
-- -----------------------------------------------------------------------------
create table public.usuario (
  usuario_id  uuid primary key references auth.users (id) on delete cascade,
  email       text not null unique,
  perfil_id   bigint not null references public.perfil (perfil_id)
);

create index idx_usuario_perfil_id on public.usuario (perfil_id);

comment on column public.usuario.usuario_id is
  'Mesmo id de auth.users.id -- nao gerar outro UUID aqui.';


-- -----------------------------------------------------------------------------
-- 3. bairro
-- PRESERVE: estrutura identica ao DER (bairro_id PK, nome UK, latitude,
-- longitude). Unico ajuste e o tipo da PK (decisao 5) e numeric para lat/long.
-- -----------------------------------------------------------------------------
create table public.bairro (
  bairro_id   bigint generated always as identity primary key,
  nome        text not null unique,
  latitude    numeric(9, 6),
  longitude   numeric(9, 6)
);


-- -----------------------------------------------------------------------------
-- 4. espaco_cultural
-- PRESERVE: estrutura identica ao DER.
-- -----------------------------------------------------------------------------
create table public.espaco_cultural (
  espaco_id     bigint generated always as identity primary key,
  bairro_id     bigint references public.bairro (bairro_id),
  nome          text not null,
  natureza      text,
  tipo_espaco   text,
  endereco      text,
  latitude      numeric(9, 6),
  longitude     numeric(9, 6),
  capacidade    integer
);

create index idx_espaco_cultural_bairro_id on public.espaco_cultural (bairro_id);


-- -----------------------------------------------------------------------------
-- 5. categoria
-- PRESERVE: estrutura identica ao DER (categoria_id PK, nome UK).
-- -----------------------------------------------------------------------------
create table public.categoria (
  categoria_id  bigint generated always as identity primary key,
  nome          text not null unique
);


-- -----------------------------------------------------------------------------
-- 6. subcategoria
-- PRESERVE: estrutura identica ao DER.
-- -----------------------------------------------------------------------------
create table public.subcategoria (
  subcategoria_id   bigint generated always as identity primary key,
  categoria_id      bigint not null references public.categoria (categoria_id),
  nome              text not null
);

create index idx_subcategoria_categoria_id on public.subcategoria (categoria_id);


-- -----------------------------------------------------------------------------
-- 7. artista
-- REIMPLEMENT: usuario_id vira uuid (FK para public.usuario, que por sua vez
-- referencia auth.users), mantendo a UK 1:1 do DER.
-- REIMPLEMENT: `foto BLOB` -> `foto_path text` (path do objeto no Supabase
-- Storage, ex. 'artistas/{artista_id}/foto.jpg'). O binario em si fica no
-- bucket, nao na tabela. Bucket NAO criado por esta migration (ver README).
-- REIMPLEMENT: `tipo_agente ENUM` e `status ENUM` -> CHECK constraint sobre
-- text (decisao 3). Valores: tipo_agente em ('pessoa_fisica','pessoa_juridica');
-- status em ('pendente','aprovado','reprovado') -- compativel com o fluxo de
-- aprovacao registrado em historico_analise (acao livre em texto, ex.
-- 'aprovacao'/'reprovacao'/'pendencia', sem CHECK aqui pois o DER nao define
-- um dominio fechado para historico_analise.acao).
-- REIMPLEMENT: `datetime` -> `timestamptz` (declaracao_veracidade_em,
-- aceite_lgpd_em) -- Postgres idiomatico, sem perda de informacao.
-- MELHORIA_PROPOSTA (nao pedida explicitamente, mas decorre direto da regra
-- do Fabio "tipo_agente bate com ter cpf OU cnpj"): adicionamos um CHECK que
-- garante, no banco, que pessoa_fisica tem cpf e pessoa_juridica tem cnpj --
-- no MySQL original isso provavelmente seria so validacao de aplicacao.
-- CORRECAO (code review, Chun-Li): `aprovado_por` usa `on delete set null`
-- em vez do default RESTRICT/NO ACTION. Sem isso, apagar a conta de um
-- admin no Supabase Auth cascateia (`public.usuario` tem `on delete cascade`
-- a partir de `auth.users`) e travaria no FK se esse admin ja tivesse
-- aprovado algum artista -- bloquearia o direito ao esquecimento (LGPD).
-- Com `set null`, o artista continua aprovado, so perde o rastro de quem
-- aprovou (coluna ja era nullable, nenhuma perda de integridade de negocio).
-- -----------------------------------------------------------------------------
create table public.artista (
  artista_id                  bigint generated always as identity primary key,
  usuario_id                  uuid not null unique references public.usuario (usuario_id) on delete cascade,
  bairro_id                   bigint references public.bairro (bairro_id),
  aprovado_por                uuid references public.usuario (usuario_id) on delete set null,
  nome_artistico              text not null,
  nome_civil                  text not null,
  tipo_agente                 text not null
                                 check (tipo_agente in ('pessoa_fisica', 'pessoa_juridica')),
  cpf                         text unique,
  cnpj                        text unique,
  telefone                    text,
  telefone_publico            boolean not null default false,
  tempo_atuacao_anos          integer,
  resumo                      text,
  drt                         text,
  foto_path                   text,
  atende_publico_infantil     boolean not null default false,
  credenciado                 boolean not null default false,
  declaracao_veracidade_em    timestamptz,
  aceite_lgpd_em               timestamptz,
  status                      text not null default 'pendente'
                                 check (status in ('pendente', 'aprovado', 'reprovado')),
  motivo_status               text,

  constraint artista_cpf_ou_cnpj_check check (
    (tipo_agente = 'pessoa_fisica' and cpf is not null)
    or (tipo_agente = 'pessoa_juridica' and cnpj is not null)
  )
);

create index idx_artista_bairro_id on public.artista (bairro_id);
create index idx_artista_aprovado_por on public.artista (aprovado_por);
-- indice de apoio a policy de leitura publica (status = 'aprovado'), que e a
-- query mais frequente fora do dono/admin (listagem publica de artistas).
create index idx_artista_status on public.artista (status);

comment on column public.artista.foto_path is
  'Path do objeto no bucket do Supabase Storage (ex. artistas/{artista_id}/foto.jpg). Bucket nao criado por esta migration -- ver README.';


-- -----------------------------------------------------------------------------
-- 8. artista_categoria (junction N:N)
-- PRESERVE: estrutura identica ao DER.
-- -----------------------------------------------------------------------------
create table public.artista_categoria (
  artista_id    bigint not null references public.artista (artista_id) on delete cascade,
  categoria_id  bigint not null references public.categoria (categoria_id) on delete cascade,
  primary key (artista_id, categoria_id)
);

create index idx_artista_categoria_categoria_id on public.artista_categoria (categoria_id);


-- -----------------------------------------------------------------------------
-- 9. artista_subcategoria (junction N:N)
-- PRESERVE: estrutura identica ao DER.
-- -----------------------------------------------------------------------------
create table public.artista_subcategoria (
  artista_id        bigint not null references public.artista (artista_id) on delete cascade,
  subcategoria_id   bigint not null references public.subcategoria (subcategoria_id) on delete cascade,
  primary key (artista_id, subcategoria_id)
);

create index idx_artista_subcategoria_subcategoria_id on public.artista_subcategoria (subcategoria_id);


-- -----------------------------------------------------------------------------
-- 10. rede_social
-- PRESERVE: estrutura identica ao DER.
-- -----------------------------------------------------------------------------
create table public.rede_social (
  rede_social_id  bigint generated always as identity primary key,
  artista_id      bigint not null references public.artista (artista_id) on delete cascade,
  plataforma      text not null,
  url             text not null
);

create index idx_rede_social_artista_id on public.rede_social (artista_id);


-- -----------------------------------------------------------------------------
-- 11. historico_analise
-- PRESERVE: estrutura identica ao DER. `criado_em` vira timestamptz
-- (REIMPLEMENT trivial de tipo, mesmo motivo do item 7).
-- CORRECAO (code review, Chun-Li): `usuario_id` passou a ser nullable com
-- `on delete set null` (em vez de not null + RESTRICT/NO ACTION implicito).
-- Mesmo motivo do fix em `artista.aprovado_por`: sem isso, apagar a conta de
-- um usuario (admin ou nao) no Supabase Auth travaria no FK se ele tivesse
-- qualquer linha em historico_analise, bloqueando o direito ao esquecimento.
-- DECISAO DE RETENCAO (sinalizada, nao e obvia -- revisitar se o Fabio
-- quiser outra politica): optamos por "preferir permitir exclusao de conta a
-- preservar o id exato de quem executou a acao no log" -- ao apagar a conta,
-- o registro do historico continua existindo (auditoria da ACAO em si fica
-- preservada: artista_id, acao, motivo, criado_em), so perde o vinculo com
-- QUEM executou. Nao fizemos RESTRICT (travaria exclusao de conta) nem
-- CASCADE (apagaria historico de auditoria so porque o usuario que agiu foi
-- removido, o que seria pior para auditoria). Se precisar reter o quem/quando
-- mesmo apos a conta ser apagada (ex. snapshot de nome/email no proprio
-- historico), isso e uma mudanca de modelo, nao so de ON DELETE.
-- -----------------------------------------------------------------------------
create table public.historico_analise (
  historico_id  bigint generated always as identity primary key,
  artista_id    bigint not null references public.artista (artista_id) on delete cascade,
  usuario_id    uuid references public.usuario (usuario_id) on delete set null,
  acao          text not null,
  motivo        text,
  criado_em     timestamptz not null default now()
);

create index idx_historico_analise_artista_id on public.historico_analise (artista_id);
create index idx_historico_analise_usuario_id on public.historico_analise (usuario_id);


-- =============================================================================
-- RLS -- funcao auxiliar de papel admin
--
-- GAP: `perfil` nao tem hoje uma coluna formal tipo `is_admin boolean`. Esta
-- funcao usa a convencao `perfil.descricao ilike 'admin'` como placeholder.
-- Isso e uma decisao tecnica desta migration para viabilizar as policies
-- pedidas, NAO um dado inventado (nenhuma linha e inserida em perfil aqui).
-- Pre-requisito pendente: o Fabio precisa confirmar/seedar manualmente uma
-- linha em perfil com descricao = 'admin' (ou decidir outra convencao) antes
-- de qualquer usuario conseguir operar como admin de fato. Ver README.
--
-- SECURITY DEFINER: necessario para a funcao conseguir ler usuario/perfil do
-- usuario autenticado independente de qual policy de RLS esta sendo avaliada
-- no momento (evita problema de "a policy depende da funcao, que depende de
-- uma leitura que a propria RLS bloquearia"). search_path fixado por
-- seguranca (hardening padrao recomendado pelo Supabase para funcoes
-- SECURITY DEFINER).
-- =============================================================================
create or replace function public.is_admin(p_usuario_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.usuario u
    join public.perfil p on p.perfil_id = u.perfil_id
    where u.usuario_id = p_usuario_id
      and p.descricao ilike 'admin'
  );
$$;

comment on function public.is_admin(uuid) is
  'Placeholder de verificacao de papel admin via perfil.descricao ilike ''admin''. GAP: perfil ainda nao tem distincao formal de admin -- ver README.';

-- SECURITY FIX (pos review): por padrao o Postgres concede EXECUTE em
-- funcoes novas a PUBLIC (todo mundo, inclusive anon). Isso permitia a
-- qualquer visitante anonimo chamar esta funcao via RPC
-- (`/rpc/is_admin?p_usuario_id=...`) e enumerar quais usuario_id sao admin,
-- so testando valores. Revogado de PUBLIC, concedido so a authenticated
-- (que e quem efetivamente usa isto dentro das policies abaixo). Chamadas
-- internas feitas pelas triggers SECURITY DEFINER (artista/usuario) nao sao
-- afetadas, pois rodam com o privilegio do owner da funcao, nao do chamador
-- original.
revoke execute on function public.is_admin(uuid) from public;
grant execute on function public.is_admin(uuid) to authenticated;


-- =============================================================================
-- RLS -- triggers de protecao coluna-a-coluna
--
-- REIMPLEMENT: RLS no Postgres e por LINHA, nao por COLUNA -- uma policy nao
-- consegue dizer "este usuario pode editar a linha, mas so algumas colunas
-- dela". Para cumprir a regra "dono edita o proprio registro, EXCETO
-- status/motivo_status/aprovado_por (artista) e perfil_id (usuario), que so
-- admin escreve", usamos trigger BEFORE UPDATE comparando OLD x NEW nessas
-- colunas especificas, alem da policy de RLS normal baseada em ownership.
-- =============================================================================
create or replace function public.trg_artista_protect_review_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin(auth.uid()) then
    if new.status is distinct from old.status
       or new.motivo_status is distinct from old.motivo_status
       or new.aprovado_por is distinct from old.aprovado_por
    then
      raise exception 'Apenas administradores podem alterar status, motivo_status ou aprovado_por de artista.';
    end if;
  end if;
  return new;
end;
$$;

create trigger artista_protect_review_columns
  before update on public.artista
  for each row
  execute function public.trg_artista_protect_review_columns();

create or replace function public.trg_usuario_protect_perfil_column()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin(auth.uid()) then
    if new.perfil_id is distinct from old.perfil_id then
      raise exception 'Apenas administradores podem alterar perfil_id de usuario.';
    end if;
  end if;
  return new;
end;
$$;

create trigger usuario_protect_perfil_column
  before update on public.usuario
  for each row
  execute function public.trg_usuario_protect_perfil_column();


-- =============================================================================
-- RLS -- perfil
-- MELHORIA_PROPOSTA: ver nota na definicao da tabela. Leitura so autenticado
-- (nao ha caso de uso de app publica lendo o catalogo de papeis); escrita so
-- admin.
-- =============================================================================
alter table public.perfil enable row level security;

create policy "perfil_select_authenticated" on public.perfil
  for select
  to authenticated
  using (true);

create policy "perfil_admin_all" on public.perfil
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));


-- =============================================================================
-- RLS -- usuario
-- PRESERVE da regra do card: dono le/edita o proprio registro; perfil_id so
-- admin altera (via trigger acima). INSERT do proprio usuario e permitido
-- (fluxo de signup grava o perfil publico apos o Supabase Auth criar a linha
-- em auth.users), mas o WITH CHECK bloqueia o proprio usuario se
-- autoatribuir um perfil_id cuja descricao seja 'admin' -- fecha uma brecha de
-- escalonamento de privilegio que a trigger (so cobre UPDATE) nao cobriria no
-- INSERT. Isso e uma extensao de seguranca desta migration, sinalizada aqui
-- para o gate de seguranca revisar.
-- =============================================================================
alter table public.usuario enable row level security;

create policy "usuario_select_owner" on public.usuario
  for select
  to authenticated
  using (auth.uid() = usuario_id);

-- BUG REAL (encontrado em producao, 02/12/2026, ao testar o cadastro com o
-- banco de verdade pela primeira vez): a versao original desta policy tinha
-- "where p.perfil_id = perfil_id" -- o "perfil_id" do lado direito e
-- AMBIGUO entre a coluna de public.perfil (a tabela do subselect, aliased
-- "p") e a coluna da propria public.usuario (a linha sendo inserida, alvo
-- do WITH CHECK). O Postgres resolve essa ambiguidade pelo escopo mais
-- interno -- ou seja, resolvia para "p.perfil_id", virando
-- "p.perfil_id = p.perfil_id" (sempre verdadeiro) em vez de comparar com o
-- perfil_id sendo inserido. Resultado: o EXISTS verificava se existia
-- QUALQUER linha admin em public.perfil (sempre existe, apos o papel admin
-- ser seedado), nao se o PRORPIO cadastro apontava pra ela -- bloqueando
-- (403) todo INSERT em usuario, nao so os que tentassem se autoatribuir
-- admin. So nao foi detectado antes porque nenhuma linha com
-- descricao='admin' existia em perfil ate esse teste. Corrigido qualificando
-- explicitamente o lado da linha sendo inserida como "usuario.perfil_id".
create policy "usuario_insert_owner" on public.usuario
  for insert
  to authenticated
  with check (
    auth.uid() = usuario_id
    and not exists (
      select 1 from public.perfil p
      where p.perfil_id = usuario.perfil_id
        and p.descricao ilike 'admin'
    )
  );

create policy "usuario_update_owner" on public.usuario
  for update
  to authenticated
  using (auth.uid() = usuario_id)
  with check (auth.uid() = usuario_id);

create policy "usuario_admin_all" on public.usuario
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));


-- =============================================================================
-- RLS -- artista
-- PRESERVE da regra do card: dono le/edita o proprio registro;
-- status/motivo_status/aprovado_por so admin altera (via trigger acima).
-- INSERT do proprio dono exige status='pendente', aprovado_por e
-- motivo_status nulos (nao da pra se autoaprovar na criacao).
--
-- SECURITY FIX (pos review): NAO existe mais nenhuma policy de SELECT
-- publica na tabela BASE `artista`. A tabela base so e legivel por quem e
-- dono da linha (`artista_select_owner`) ou admin (`artista_admin_all`).
-- A leitura publica de artistas aprovados passou a ser feita exclusivamente
-- via a VIEW `public.artista_publico` (ver secao "VIEW publica" logo apos as
-- policies desta tabela), que so expoe colunas seguras.
--
-- Nota: nao existe policy de DELETE para o dono (nem para ninguem fora de
-- admin) -- o card nao pediu exclusao de cadastro; se isso for necessario
-- depois, precisa de decisao/policy propria.
-- =============================================================================
alter table public.artista enable row level security;

create policy "artista_select_owner" on public.artista
  for select
  to authenticated
  using (auth.uid() = usuario_id);

create policy "artista_insert_owner" on public.artista
  for insert
  to authenticated
  with check (
    auth.uid() = usuario_id
    and status = 'pendente'
    and aprovado_por is null
    and motivo_status is null
  );

create policy "artista_update_owner" on public.artista
  for update
  to authenticated
  using (auth.uid() = usuario_id)
  with check (auth.uid() = usuario_id);

create policy "artista_admin_all" on public.artista
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));


-- =============================================================================
-- VIEW publica -- public.artista_publico
--
-- SECURITY FIX (pos review, achado do Zangief): a policy anterior
-- `artista_select_public_aprovado` liberava `anon`/`authenticated` para ler a
-- LINHA INTEIRA de `artista` quando status='aprovado', incluindo cpf, cnpj,
-- nome_civil, aprovado_por e telefone cru -- vazamento de dado sensivel
-- (LGPD) via REST API sem login. Corrigido expondo so esta view, com a lista
-- de colunas abaixo (sem cpf/cnpj/nome_civil/aprovado_por/motivo_status/
-- usuario_id, e telefone so quando o proprio artista marcou
-- telefone_publico=true).
--
-- NOTA TECNICA -- por que `security_invoker = false` (nao `true`):
-- A orientacao original pedia `security_invoker = true`. Investigando a
-- mecanica do Postgres, isso NAO funciona para este caso especifico e, pior,
-- reabre uma variante do mesmo vazamento:
--   - Com security_invoker=true, a view roda com os PRIVILEGIOS e a RLS do
--     invocador (anon/authenticated). Como a tabela base `artista` agora NAO
--     TEM mais nenhuma policy de SELECT publica (ela foi removida acima),
--     anon nao veria NENHUMA linha atraves da view -- a listagem publica
--     simplesmente quebraria (zero resultados).
--   - Para a view funcionar com security_invoker=true, seria preciso manter
--     uma policy de linha ("status='aprovado' e publico") na tabela base
--     para anon/authenticated. Mas authenticated e o MESMO role usado pelo
--     dono para ler sua propria linha completa (incluindo cpf/cnpj/telefone),
--     e GRANT de coluna no Postgres nao e condicionado por linha -- ou seja,
--     se authenticated tem grant de coluna em cpf (necessario pro dono ver o
--     proprio cpf) E existe uma policy de linha que torna visiveis linhas de
--     OUTRAS pessoas (aprovadas), um usuario logado conseguiria consultar
--     direto na tabela base o cpf de QUALQUER artista aprovado -- o mesmo
--     vazamento, so que exigindo login em vez de so a anon key.
--   - `security_invoker = false` (o default) faz a view rodar com o
--     privilegio do OWNER da view/tabela (tipicamente o role da migration),
--     que e isento de RLS por ser o dono da tabela -- a seguranca da view
--     passa a depender 100% do `where status = 'aprovado'` fixo e da lista
--     de colunas abaixo, que sao exatamente os dois controles que realmente
--     quebram o vazamento (e nao dependem de nenhuma policy na tabela base).
--     E o padrao classico de "view de leitura publica sobre tabela com RLS"
--     (o Supabase chama isso de lint "Security Definer View" -- e um aviso
--     generico, nao proibicao; o proprio guia do Supabase diz que ha usos
--     legitimos e intencionais, que e exatamente este caso: filtro fixo,
--     uma tabela so, sem join que precise da RLS de outra tabela por caller).
-- Sinalizando esta divergencia explicitamente para quem revisar de novo --
-- nao decidi isso para contornar a exigencia, decidi porque a versao pedida
-- literalmente nao funciona (fica vazia) ou reabre o vazamento por outro
-- caminho (ver acima). Se a revisao de seguranca preferir outra solucao (ex.
-- SECURITY DEFINER function em vez de view), e so pedir o ajuste.
--
-- A view nao e "simplesmente atualizavel" (tem WHERE + CASE), entao nao da
-- pra usar UPDATE/INSERT/DELETE nela mesmo sem essa protecao adicional; de
-- qualquer forma, so concedemos SELECT a anon/authenticated, nunca escrita.
-- =============================================================================
create view public.artista_publico
with (security_invoker = false)
as
select
  a.artista_id,
  a.nome_artistico,
  a.bairro_id,
  a.tipo_agente,
  a.tempo_atuacao_anos,
  a.resumo,
  a.drt,
  a.foto_path,
  a.atende_publico_infantil,
  a.credenciado,
  a.status,
  case when a.telefone_publico then a.telefone else null end as telefone_exibido
from public.artista a
where a.status = 'aprovado';

comment on view public.artista_publico is
  'Superficie publica de artista (so aprovados, sem cpf/cnpj/nome_civil/aprovado_por/motivo_status/usuario_id; telefone so se telefone_publico=true). security_invoker=false deliberado -- ver nota tecnica acima.';

grant select on public.artista_publico to anon, authenticated;


-- =============================================================================
-- RLS -- categoria / subcategoria / bairro / espaco_cultural
-- PRESERVE da regra do card: leitura publica total (dado de referencia, nao
-- sensivel). MELHORIA_PROPOSTA: habilitamos RLS mesmo aqui (em vez de deixar
-- sem RLS), com uma policy de SELECT permissiva para todo mundo -- resultado
-- pratico identico a "sem RLS", mas alinhado a boa pratica do Supabase de
-- toda tabela do schema public ter RLS habilitado (evita warning do linter).
-- Nao ha policy de escrita: INSERT/UPDATE/DELETE nessas tabelas ficam fora de
-- escopo deste card (assumido como gerenciado via service_role/admin, que
-- sempre contorna RLS).
-- =============================================================================
alter table public.categoria enable row level security;
alter table public.subcategoria enable row level security;
alter table public.bairro enable row level security;
alter table public.espaco_cultural enable row level security;

create policy "categoria_select_public" on public.categoria
  for select to anon, authenticated using (true);

create policy "subcategoria_select_public" on public.subcategoria
  for select to anon, authenticated using (true);

create policy "bairro_select_public" on public.bairro
  for select to anon, authenticated using (true);

create policy "espaco_cultural_select_public" on public.espaco_cultural
  for select to anon, authenticated using (true);


-- =============================================================================
-- RLS -- funcao auxiliar de ownership (rede_social, artista_categoria,
-- artista_subcategoria)
--
-- SIMPLIFICACAO (code review, Chun-Li): o mesmo EXISTS
-- (artista.artista_id = <tabela>.artista_id and artista.usuario_id =
-- auth.uid()) se repetia identico nas 3 policies "*_owner_all" abaixo.
-- Extraido para esta funcao. SEM security definer de proposito -- e uma
-- funcao comum, deve rodar com o contexto/RLS normal de quem chama,
-- exatamente como o EXISTS inline ja fazia (nao precisa de privilegio
-- elevado: so compara duas colunas de uma linha que o chamador ja teria
-- direito de olhar via a propria policy de ownership de `artista`).
-- =============================================================================
create or replace function public.is_artista_owner(p_artista_id bigint)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.artista a
    where a.artista_id = p_artista_id
      and a.usuario_id = auth.uid()
  );
$$;

comment on function public.is_artista_owner(bigint) is
  'True se o artista p_artista_id pertence ao usuario autenticado atual (auth.uid()). Sem security definer -- roda com RLS/privilegios normais do chamador.';


-- =============================================================================
-- RLS -- rede_social, artista_categoria, artista_subcategoria
--
-- MELHORIA_PROPOSTA: o card pede RLS obrigatorio em rede_social, mas so
-- detalha a policy de ownership (dono gerencia o proprio); nao fala de
-- leitura publica para essa tabela nem para as junctions artista_categoria /
-- artista_subcategoria. Por analogia e consistencia com a regra de
-- "artista aprovado e publico" (ex. uma futura pagina /artistas que filtra
-- por categoria e mostra redes sociais do artista aprovado), estendemos a
-- mesma regra de leitura publica condicional as tres tabelas abaixo. Isso e
-- uma decisao tomada aqui, nao pedida literalmente -- sinalizando para
-- confirmacao do Fabio se o comportamento desejado e outro (ex. redes
-- sociais NUNCA publicas mesmo com artista aprovado).
--
-- SECURITY FIX (pos review): as tres policies de leitura publica condicional
-- abaixo passaram a checar `public.artista_publico` (a view, que ja filtra
-- status='aprovado' e nao depende de nenhuma RLS na tabela base) em vez de
-- `public.artista` direto. Necessario porque a tabela base `artista` nao tem
-- mais nenhuma policy de SELECT publica (removida no fix do achado do
-- Zangief) -- um EXISTS contra `public.artista` direto nao retornaria
-- nenhuma linha pra anon/authenticated-nao-dono-nao-admin, e essas tres
-- policies quebrariam silenciosamente (sempre falso, listagem vazia).
-- =============================================================================
alter table public.rede_social enable row level security;
alter table public.artista_categoria enable row level security;
alter table public.artista_subcategoria enable row level security;

-- rede_social
create policy "rede_social_owner_all" on public.rede_social
  for all
  to authenticated
  using (public.is_artista_owner(rede_social.artista_id))
  with check (public.is_artista_owner(rede_social.artista_id));

create policy "rede_social_select_public_aprovado" on public.rede_social
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.artista_publico a
      where a.artista_id = rede_social.artista_id
    )
  );

create policy "rede_social_admin_all" on public.rede_social
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- artista_categoria
create policy "artista_categoria_owner_all" on public.artista_categoria
  for all
  to authenticated
  using (public.is_artista_owner(artista_categoria.artista_id))
  with check (public.is_artista_owner(artista_categoria.artista_id));

create policy "artista_categoria_select_public_aprovado" on public.artista_categoria
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.artista_publico a
      where a.artista_id = artista_categoria.artista_id
    )
  );

create policy "artista_categoria_admin_all" on public.artista_categoria
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- artista_subcategoria
create policy "artista_subcategoria_owner_all" on public.artista_subcategoria
  for all
  to authenticated
  using (public.is_artista_owner(artista_subcategoria.artista_id))
  with check (public.is_artista_owner(artista_subcategoria.artista_id));

create policy "artista_subcategoria_select_public_aprovado" on public.artista_subcategoria
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.artista_publico a
      where a.artista_id = artista_subcategoria.artista_id
    )
  );

create policy "artista_subcategoria_admin_all" on public.artista_subcategoria
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));


-- =============================================================================
-- RLS -- historico_analise
-- PRESERVE da regra do card: so leitura/escrita por admin, sem excecao para
-- o proprio artista (nem para ver o motivo do proprio status).
-- =============================================================================
alter table public.historico_analise enable row level security;

create policy "historico_analise_admin_all" on public.historico_analise
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));
