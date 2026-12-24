-- Homologação somente: replay do mesmo hash com conteúdo diferente deve falhar.
-- A coluna armazena fingerprint canônico do JSONB (não token/credencial).
alter table sm_connect_hml.eduzz_lotes_v2
 add column if not exists conteudo_md5 text;
create or replace function public.sm_connect_hml_confirmar_lote_v2(
 p_hash text, p_registros jsonb
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare uid uuid := auth.uid();
declare n integer; candidates integer; rec jsonb; batch uuid; already boolean;
declare fingerprint text; stored text;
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
 fingerprint:=md5(p_registros::text);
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
 insert into sm_connect_hml.eduzz_lotes_v2(hash_sha256,criado_por,total,candidatas,conteudo_md5)
 values(p_hash,uid,n,candidates,fingerprint) on conflict(hash_sha256) do nothing
 returning id into batch;
 already:=batch is null;
 if already then
   select id,conteudo_md5 into batch,stored from sm_connect_hml.eduzz_lotes_v2 where hash_sha256=p_hash;
   if stored is distinct from fingerprint then raise exception 'hash_replay_content_mismatch'; end if;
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
