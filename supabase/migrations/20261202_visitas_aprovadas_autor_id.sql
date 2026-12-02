-- Ranking do jogo Missão Patrimônio (aplicada em 02/12/2026).
-- A leitura pública passa a devolver `autor_id`: um código anônimo por autor,
-- para somar os relatos da mesma pessoa sem expor o e-mail. É um trecho do
-- SHA-256 do e-mail com um segredo que só existe no banco (o hash da senha de
-- moderação), então não dá para descobrir o e-mail a partir do código.
drop function public.visitas_aprovadas();
create function public.visitas_aprovadas()
returns table (id uuid, criado_em timestamptz, local_id text, local_nome text,
               situacao text, comentario text, autor text, autor_id text, foto_publica text)
language sql stable security definer set search_path = ''
as $$
  select v.id, v.criado_em, v.local_id, v.local_nome, v.situacao, v.comentario,
         split_part(trim(v.nome), ' ', 1),
         left(encode(sha256(convert_to(lower(trim(v.email)) || coalesce((select c.senha_hash from public.moderacao_config c limit 1), ''), 'UTF8')), 'hex'), 12),
         v.foto_publica
  from public.visitas v
  where v.status = 'aprovado'
  order by v.criado_em desc
  limit 1000
$$;
revoke all on function public.visitas_aprovadas() from public;
grant execute on function public.visitas_aprovadas() to anon, authenticated;
