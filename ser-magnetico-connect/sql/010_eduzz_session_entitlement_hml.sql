-- HML ONLY. Session-derived authorization; no user ID/email accepted by public RPC.
-- 1) Private deterministic evaluator, never callable by ordinary API roles.
create or replace function sm_connect_hml.avaliar_email_snapshot_v2(
 p_email text,p_produto text
) returns boolean language sql stable security definer set search_path=''
as $$
 with ultimo as (
   select id from sm_connect_hml.eduzz_lotes_v2
   where fonte='eduzz_hml_ficticia' and status='confirmado'
   order by ordem_importacao desc limit 1
 ), alunos as (
   select distinct aluno_externo_id
   from sm_connect_hml.eduzz_linhas_v2 m
   join ultimo u on u.id=m.lote_id
   where lower(trim(m.email_ficticio))=lower(trim(p_email))
 ), registros as (
   select m.* from sm_connect_hml.eduzz_linhas_v2 m
   join ultimo u on u.id=m.lote_id
   where m.aluno_externo_id=(select min(aluno_externo_id) from alunos)
 )
 select
   p_email is not null
   and lower(trim(p_email)) like '%@example.invalid'
   and p_produto in ('bio-humano','dam-rapido','bio-pet','espiritos-miasmas')
   and (select count(*)=1 from alunos)
   and (select count(distinct lower(trim(email_ficticio)))=1 from registros)
   and (select count(*)=1 and coalesce(bool_and(candidata and status_normalizado='ativa'),false)
        from registros where produto=p_produto);
$$;
revoke all on function sm_connect_hml.avaliar_email_snapshot_v2(text,text)
 from public,anon,authenticated;

-- 2) Public RPC for HML only, with auth.uid (no p_auth_user_id/p_email).
-- Real Auth account must exist and its email be explicitly confirmed.
create or replace function public.sm_connect_hml_minha_permissao_v2(
 p_produto text
) returns boolean language sql stable security definer set search_path=''
as $$
 select coalesce((
 select sm_connect_hml.avaliar_email_snapshot_v2(u.email::text,p_produto)
 from auth.users u
 where u.id=auth.uid()
   and u.email_confirmed_at is not null
   and u.email is not null
   and u.is_anonymous is false
   and u.deleted_at is null
   and (u.banned_until is null or u.banned_until<=now())
 ),false)
 and auth.role()='authenticated';
$$;
revoke all on function public.sm_connect_hml_minha_permissao_v2(text)
 from public,anon;
grant execute on function public.sm_connect_hml_minha_permissao_v2(text)
 to authenticated;
