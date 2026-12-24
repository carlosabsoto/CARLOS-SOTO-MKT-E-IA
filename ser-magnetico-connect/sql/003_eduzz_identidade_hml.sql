-- HML ONLY: vínculo comprovado/administrativo entre matrícula Eduzz fictícia e identidade de teste.
-- Não vincular e-mail informado pelo cliente. Nunca criar usuários Supabase reais neste cenário.
create table if not exists sm_connect_hml.eduzz_identidades (
 id uuid primary key default gen_random_uuid(),
 aluno_externo_id text not null unique,
 auth_user_id uuid not null unique,
 comprovacao text not null check(comprovacao in ('administrador_hml','oauth_email_verificado')),
 confirmado_em timestamptz not null default now(),
 confirmado_por text not null
);
alter table sm_connect_hml.eduzz_identidades enable row level security;
revoke all on sm_connect_hml.eduzz_identidades from public,anon,authenticated;

create or replace function sm_connect_hml.vincular_identidade_ficticia(
 p_aluno_externo_id text,p_auth_user_id uuid,p_responsavel text)
returns jsonb language plpgsql security invoker set search_path=''
as $$
declare existe boolean;
begin
 if p_auth_user_id is null or p_aluno_externo_id is null
    or p_aluno_externo_id !~ '^EDZ-[0-9]{4,}$'
    or p_responsavel is null or length(trim(p_responsavel))<3 then
  raise exception 'Dados de vínculo de homologação inválidos';
 end if;
 select exists(
  select 1 from sm_connect_hml.eduzz_matriculas m
  join sm_connect_hml.eduzz_importacoes i on i.id=m.lote_id
  where m.aluno_externo_id=p_aluno_externo_id and i.status='confirmada'
  and i.origem='eduzz_simulado'
 ) into existe;
 if not existe then raise exception 'Matrícula fictícia inexistente ou não confirmada'; end if;
 if exists(select 1 from sm_connect_hml.eduzz_identidades
           where aluno_externo_id=p_aluno_externo_id and auth_user_id<>p_auth_user_id)
 or exists(select 1 from sm_connect_hml.eduzz_identidades
           where auth_user_id=p_auth_user_id and aluno_externo_id<>p_aluno_externo_id) then
  raise exception 'Conflito de vínculo, exige revisão administrativa';
 end if;
 insert into sm_connect_hml.eduzz_identidades(aluno_externo_id,auth_user_id,comprovacao,confirmado_por)
 values(p_aluno_externo_id,p_auth_user_id,'administrador_hml',trim(p_responsavel))
 on conflict(aluno_externo_id) do nothing;
 return jsonb_build_object('aluno',p_aluno_externo_id,'vinculado',true,'apenas_homologacao',true);
end;
$$;
revoke all on function sm_connect_hml.vincular_identidade_ficticia(text,uuid,text) from public,anon,authenticated;

create or replace function sm_connect_hml.simular_direito_por_identidade(
 p_auth_user_id uuid,p_produto text)
returns boolean language sql stable security invoker set search_path=''
as $$
 select exists (
 select 1 from sm_connect_hml.eduzz_identidades v
 join sm_connect_hml.eduzz_matriculas m on m.aluno_externo_id=v.aluno_externo_id
 join sm_connect_hml.eduzz_importacoes i on i.id=m.lote_id
 where v.auth_user_id=p_auth_user_id
 and m.produto=p_produto and m.validacao='candidata'
 and m.status_normalizado='ativa' and i.status='confirmada'
 and i.origem='eduzz_simulado'
 );
$$;
revoke all on function sm_connect_hml.simular_direito_por_identidade(uuid,text) from public,anon,authenticated;
