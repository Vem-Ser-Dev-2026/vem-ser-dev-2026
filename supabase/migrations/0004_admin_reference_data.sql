-- =============================================================================
-- VSD26-29/VSD26-30 -- area administrativa (VSD26-25) -- policies de escrita
-- para dado de referencia.
--
-- GAP encontrado na migration 0001: categoria/subcategoria/bairro/
-- espaco_cultural ganharam RLS habilitado e policy de leitura publica, mas
-- NUNCA ganharam policy de escrita para admin (diferente de artista,
-- historico_analise, rede_social, usuario, perfil, que ja tinham
-- "*_admin_all" desde o inicio). Sem isso, a area administrativa nao
-- conseguiria criar/editar/excluir categoria, subcategoria, bairro nem
-- espaco_cultural -- toda tentativa de escrita seria negada pela RLS mesmo
-- vindo de um admin de verdade.
--
-- PRESERVE do padrao ja estabelecido: mesmo formato "for all ... using
-- is_admin(auth.uid()) with check is_admin(auth.uid())" usado em todas as
-- outras tabelas do schema. Leitura publica (das migrations anteriores)
-- continua intacta -- isto so ADICIONA a policy de escrita que faltava.
-- =============================================================================

create policy "categoria_admin_all" on public.categoria
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "subcategoria_admin_all" on public.subcategoria
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "bairro_admin_all" on public.bairro
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "espaco_cultural_admin_all" on public.espaco_cultural
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));
