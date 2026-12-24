-- PR #3: simulador de audiência OAuth, aplicado APENAS em sm_connect_hml.
-- ATENÇÃO: não modifica app_private.mcp_access_token_hook em produção.
-- Cliente estático será cadastrado no Supabase Auth Admin, NÃO via INSERT em auth.oauth_clients.
create table if not exists sm_connect_hml.connect_oauth_config (
 client_id uuid primary key,
 recurso text not null check(recurso='https://ser-magnetico-connect-hml.vercel.app/mcp-oauth'),
 status text not null check(status in ('ativo','suspenso')),
 criado_em timestamptz not null default now()
);
alter table sm_connect_hml.connect_oauth_config enable row level security;
revoke all on sm_connect_hml.connect_oauth_config from public,anon,authenticated;

create or replace function sm_connect_hml.simular_hook_audiencia(p_event jsonb)
returns jsonb language plpgsql stable security invoker set search_path=''
as $$
declare claims jsonb; cid text; destino text;
begin
 claims:=p_event->'claims'; cid:=claims->>'client_id';
 if cid is null or claims->>'role'<>'authenticated' then return p_event; end if;
 if exists(select 1 from app_private.mcp_oauth_clients where client_id=cid) then
 destino:=case
 when cid in ('57a3c47e-e6b7-4126-8570-5ab868717d8d','fff8928a-5eec-4104-ad9c-fe7709746bac')
 then 'https://ser-magnetico-mcp-oficial-piloto.vercel.app/mcp-oauth'
 when cid in ('9ea62025-ac68-4b2c-9320-f3b82d1540e5','4a7759d4-db68-424c-9345-ac3349fdea23')
 then 'https://ser-magnetico-mcp-dam-piloto.vercel.app/mcp-oauth'
 when cid='17ac9345-ae30-4b29-905e-917c4e3ebff1'
 then 'https://ser-magnetico-mcp-bio-pet-piloto.vercel.app/mcp-oauth'
 when cid='e898a0bb-3360-4cb5-95ae-5af83891b3f6'
 then 'https://ser-magnetico-mcp-espiritos-piloto.vercel.app/mcp-oauth'
 else null end;
 end if;
 if destino is null and cid ~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' then
 select c.recurso into destino from sm_connect_hml.connect_oauth_config c
 join auth.oauth_clients ac on ac.id=c.client_id
 where c.client_id=cid::uuid and c.status='ativo'
 and ac.deleted_at is null and ac.client_type::text='public'
 and ac.token_endpoint_auth_method='none' and ac.registration_type::text='manual';
 end if;
 if destino is null then return p_event; end if;
 return jsonb_set(p_event,'{claims,aud}',to_jsonb(destino),true);
end;
$$;
revoke all on function sm_connect_hml.simular_hook_audiencia(jsonb) from public,anon,authenticated;
