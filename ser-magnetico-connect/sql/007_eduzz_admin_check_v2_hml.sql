
create or replace function public.sm_connect_hml_sou_admin_v2()
returns boolean language sql stable security definer set search_path=''
as $$
 select auth.uid() is not null and exists(
  select 1 from sm_connect_hml.eduzz_admins_v2 a where a.auth_user_id=auth.uid()
 );
$$;
revoke all on function public.sm_connect_hml_sou_admin_v2() from public,anon;
grant execute on function public.sm_connect_hml_sou_admin_v2() to authenticated;
