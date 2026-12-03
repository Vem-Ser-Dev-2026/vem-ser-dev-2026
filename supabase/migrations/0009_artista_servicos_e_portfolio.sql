-- =============================================================================
-- VSD26 -- fecha 2 gaps conhecidos entre o perfil público do artista e o
-- cadastro real:
--
--   A. `artista.servicos` -- igual a `artista.especialidades` (0003), texto
--      cru separado por vírgula. O formulário de /cadastro não tem um campo
--      "Serviços" distinto de "Especialidades" hoje; esta coluna existe para
--      o ADMIN conseguir preencher/editar esse dado pelo painel (perfil
--      público já tem uma seção "Serviços" própria -- ver
--      src/app/artistas/[slug]/page.tsx -- que até agora nunca tinha dado
--      real, só `services: []` fixo em
--      src/lib/supabase/artistas-publicos.ts).
--
--   B. `artista_imagem_trabalho` -- tabela para as "Imagens dos trabalhos"
--      (Bloco 3 do formulário de /cadastro). O upload para o Storage já
--      existia (ver src/components/registration-form.tsx, path
--      `artistas/{artista_id}/trabalhos/{indice}-{nome}`), mas o path nunca
--      era gravado em lugar nenhum -- GAP já documentado inline naquele
--      arquivo. Esta migration cria a tabela; a conexão do upload a ela é
--      feita no código do formulário, não aqui.
--      Reaproveita a policy de Storage já existente
--      (`artistas_bucket_owner_write`, aplicada a todo `bucket_id='artistas'`
--      -- já cobre o subpath `trabalhos/`, nenhuma policy de Storage nova
--      é necessária).
-- =============================================================================

alter table public.artista
  add column servicos text;

comment on column public.artista.servicos is
  'Texto cru, separado por vírgula, mesma convenção de artista.especialidades (0003). Preenchido/editado pelo admin -- o formulário de /cadastro não tem campo próprio para isso hoje.';

create table public.artista_imagem_trabalho (
  imagem_id      bigint generated always as identity primary key,
  artista_id     bigint not null references public.artista (artista_id) on delete cascade,
  path           text not null,
  ordem          integer not null default 0,
  criado_em      timestamptz not null default now()
);

create index idx_artista_imagem_trabalho_artista_id on public.artista_imagem_trabalho (artista_id);

comment on table public.artista_imagem_trabalho is
  'Imagens de portfólio ("trabalhos") de um artista, path no bucket de Storage "artistas" (subpath trabalhos/). Ver 0009.';

alter table public.artista_imagem_trabalho enable row level security;

-- Mesmo padrao de rede_social (0001): dono gerencia as proprias, publico ve
-- as de artista aprovado, admin gerencia tudo.
create policy "artista_imagem_trabalho_owner_all" on public.artista_imagem_trabalho
  for all
  to authenticated
  using (public.is_artista_owner(artista_imagem_trabalho.artista_id))
  with check (public.is_artista_owner(artista_imagem_trabalho.artista_id));

create policy "artista_imagem_trabalho_select_public_aprovado" on public.artista_imagem_trabalho
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.artista_publico a
      where a.artista_id = artista_imagem_trabalho.artista_id
    )
  );

create policy "artista_imagem_trabalho_admin_all" on public.artista_imagem_trabalho
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- Reexpõe a view publica (0001, atualizada na 0007) incluindo `servicos` --
-- mesma tecnica de substituicao segura (mesmas colunas + 1 nova no final).
create or replace view public.artista_publico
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
  case when a.telefone_publico then a.telefone else null end as telefone_exibido,
  a.especialidades,
  a.disponibilidade,
  a.portfolio_url,
  a.video_url,
  a.servicos
from public.artista a
where a.status = 'aprovado';

comment on view public.artista_publico is
  'Superficie publica de artista (so aprovados, sem cpf/cnpj/nome_civil/aprovado_por/motivo_status/usuario_id; telefone so se telefone_publico=true). Atualizada na 0009 para incluir servicos (coluna desta mesma migration).';
