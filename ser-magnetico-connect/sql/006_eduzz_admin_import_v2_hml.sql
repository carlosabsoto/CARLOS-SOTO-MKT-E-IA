-- HML ONLY: admin RPC cannot be used until an admin UUID is explicitly registered.
-- Existing Eduzz staging tables are untouched. Fake students only.
create table if not exists sm_connect_hml.eduzz_admins_v2(
  auth_user_id uuid primary key,
  incluido_em timestamptz not null default now()
);
create table if not exists sm_connect_hml.eduzz_lotes_v2(
 id uuid primary key default gen_random_uuid(),
 hash_sha256 text not null unique check(hash_sha256 ~ '^[a-f0-9]{64}$'),
 criado_por uuid not null,
 criado_em timestamptz not null default now(),
 total integer not null check(total between 1 and 5000),
 candidatas integer not null check(candidatas>=0 and candidatas<=total),
 status text not null default 'confirmado' check(status='confirmado'),
 fonte text not null default 'eduzz_hml_ficticia' check(fonte='eduzz_hml_ficticia')
);
create table if not exists sm_connect_hml.eduzz_linhas_v2(
 id uuid primary key default gen_random_uuid(),
 lote_id uuid not null references sm_connect_hml.eduzz_lotes_v2(id),
 aluno_externo_id text not null check(aluno_externo_id ~ '^EDZ-[0-9]{4,}$'),
 nome_ficticio text not null,
 email_ficticio text not null check(email_ficticio like '%@example.invalid'),
 curso_origem text not null,
 produto text check(produto in ('bio-humano','dam-rapido','bio-pet','espiritos-miasmas')),
 status_normalizado text not null check(status_normalizado in
 ('ativa','inativa','cancelada','bloqueada','suspensa','pendente','expirada','desconhecida')),
 candidata boolean not null default false,
 unique(lote_id,aluno_externo_id,curso_origem)
);
alter table sm_connect_hml.eduzz_admins_v2 enable row level security;
alter table sm_connect_hml.eduzz_lotes_v2 enable row level security;
alter table sm_connect_hml.eduzz_linhas_v2 enable row level security;
revoke all on sm_connect_hml.eduzz_admins_v2 from public,anon,authenticated;
revoke all on sm_connect_hml.eduzz_lotes_v2 from public,anon,authenticated;
revoke all on sm_connect_hml.eduzz_linhas_v2 from public,anon,authenticated;

create or replace function public.sm_connect_hml_confirmar_lote_v2(
 p_hash text, p_registros jsonb
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare uid uuid := auth.uid();
declare n integer; candidates integer; rec jsonb; batch uuid; already boolean;
declare ext_id text; curso text; email text; status text; produto text; candidato boolean; nome text;
begin
 if uid is null or not exists(
   select 1 from sm_connect_hml.eduzz_admins_v2 a where a.auth_user_id=uid
 ) then raise exception 'admin_required' using errcode='42501'; end if;
 if p_hash is null or p_hash !~ '^[a-f0-9]{64}$' or
 p_registros is null or jsonb_typeof(p_registros)<>'array' then
   raise exception 'invalid_import_payload';
 end if;
 n := jsonb_array_length(p_registros);
 if n<1 or n>5000 then raise exception 'invalid_import_size'; end if;
 candidates:=0;
 for rec in select value from jsonb_array_elements(p_registros) as e(value)
 loop
  ext_id:=rec->>'alunoExternoId';curso:=rec->>'curso';
  nome:=rec->>'nome';email:=rec->>'email';
  status:=rec->>'statusNormalizado';produto:=rec->>'produto';
  candidato:=(rec->>'acao'='habilitar_apos_confirmacao');
  if ext_id is null or ext_id !~ '^EDZ-[0-9]{4,}$' or
     length(coalesce(nome,'')) not between 1 and 180 or
     length(coalesce(curso,'')) not between 1 and 180 or
     length(coalesce(email,'')) not between 17 and 254 or
     email !~ '^[a-z0-9._%+_-]+@example[.]invalid$' or
     email<>lower(email) or
     status not in ('ativa','inativa','cancelada','bloqueada','suspensa','pendente','expirada','desconhecida')
     or (produto is not null and produto not in ('bio-humano','dam-rapido','bio-pet','espiritos-miasmas'))
     or (candidato and (status<>'ativa' or produto is null or coalesce(rec->>'conflito','false')='true'))
   then raise exception 'invalid_import_row'; end if;
  if candidato then candidates:=candidates+1; end if;
 end loop;
 -- Identical hash is idempotent. No modification to existing batch.
 insert into sm_connect_hml.eduzz_lotes_v2(hash_sha256,criado_por,total,candidatas)
 values(p_hash,uid,n,candidates) on conflict(hash_sha256) do nothing
 returning id into batch;
 already:=batch is null;
 if already then
   select id into batch from sm_connect_hml.eduzz_lotes_v2 where hash_sha256=p_hash;
 else
   insert into sm_connect_hml.eduzz_linhas_v2(
    lote_id,aluno_externo_id,nome_ficticio,email_ficticio,curso_origem,produto,status_normalizado,candidata)
   select batch, x->>'alunoExternoId',x->>'nome',x->>'email',x->>'curso',
      x->>'produto',x->>'statusNormalizado',(x->>'acao'='habilitar_apos_confirmacao')
   from jsonb_array_elements(p_registros) as e(x);
 end if;
 return jsonb_build_object('status','confirmado','lote_id',batch,
 'linhas',n,'candidatas',candidates,'repetido',already,
 'licencas_geradas',false,'somente_homologacao',true);
end; $$;
revoke all on function public.sm_connect_hml_confirmar_lote_v2(text,jsonb) from public,anon;
grant execute on function public.sm_connect_hml_confirmar_lote_v2(text,jsonb) to authenticated;
