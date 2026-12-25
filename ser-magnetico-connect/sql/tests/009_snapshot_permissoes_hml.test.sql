-- Executar apenas na HML após 009. Todos os writes são revertidos.
begin;
insert into sm_connect_hml.eduzz_lotes_v2(hash_sha256,criado_por,total,candidatas,conteudo_md5)
values(repeat('1',64),'77777777-7777-4777-8777-777777777777',2,2,repeat('a',32));
insert into sm_connect_hml.eduzz_linhas_v2(lote_id,aluno_externo_id,nome_ficticio,email_ficticio,curso_origem,produto,status_normalizado,candidata)
select id,'EDZ-1001','Ana Teste','ana.exemplo@example.invalid','DAM','dam-rapido','ativa',true
from sm_connect_hml.eduzz_lotes_v2 where hash_sha256=repeat('1',64)
union all
select id,'EDZ-1001','Ana Teste','ana.exemplo@example.invalid','Bio Humano','bio-humano','ativa',true
from sm_connect_hml.eduzz_lotes_v2 where hash_sha256=repeat('1',64);
do $$
begin
if not sm_connect_hml.simular_permissao_snapshot_v2('11111111-1111-4111-8111-111111111111','dam-rapido')
 then raise exception 'FAILED active DAM';end if;
if not sm_connect_hml.simular_permissao_snapshot_v2('11111111-1111-4111-8111-111111111111','bio-humano')
 then raise exception 'FAILED active Bio';end if;
if sm_connect_hml.simular_permissao_snapshot_v2('22222222-2222-4222-8222-222222222222','dam-rapido')
 then raise exception 'FAILED user isolation';end if;
end $$;
insert into sm_connect_hml.eduzz_lotes_v2(hash_sha256,criado_por,total,candidatas,conteudo_md5)
values(repeat('2',64),'77777777-7777-4777-8777-777777777777',1,0,repeat('b',32));
insert into sm_connect_hml.eduzz_linhas_v2(lote_id,aluno_externo_id,nome_ficticio,email_ficticio,curso_origem,produto,status_normalizado,candidata)
select id,'EDZ-1001','Ana Teste','ana.exemplo@example.invalid','DAM','dam-rapido','cancelada',false
from sm_connect_hml.eduzz_lotes_v2 where hash_sha256=repeat('2',64);
do $$
begin
if sm_connect_hml.simular_permissao_snapshot_v2('11111111-1111-4111-8111-111111111111','dam-rapido')
 then raise exception 'FAILED canceled DAM';end if;
if sm_connect_hml.simular_permissao_snapshot_v2('11111111-1111-4111-8111-111111111111','bio-humano')
 then raise exception 'FAILED missing Bio';end if;
end $$;
rollback;
