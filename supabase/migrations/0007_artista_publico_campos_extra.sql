-- =============================================================================
-- Atualiza a view public.artista_publico (criada na 0001) para expor as
-- colunas adicionadas na 0003 (especialidades, disponibilidade, portfolio_url,
-- video_url) -- a view original foi criada ANTES dessas colunas existirem,
-- então nunca as expôs. Sem isso, /artistas, /artistas/[slug] e /mapa não
-- conseguem mostrar especialidades/disponibilidade reais (ver VSD26: ligação
-- das telas públicas ao Supabase real).
--
-- `create or replace view` com a MESMA lista de colunas anteriores + as
-- novas no final -- substituição segura, não quebra nada que já dependia da
-- ordem/posição das colunas originais.
-- =============================================================================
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
  a.video_url
from public.artista a
where a.status = 'aprovado';

comment on view public.artista_publico is
  'Superficie publica de artista (so aprovados, sem cpf/cnpj/nome_civil/aprovado_por/motivo_status/usuario_id; telefone so se telefone_publico=true). Atualizada na 0007 para incluir especialidades/disponibilidade/portfolio_url/video_url (colunas da 0003, faltantes na view original).';
