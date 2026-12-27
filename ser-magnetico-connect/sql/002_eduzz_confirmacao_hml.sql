-- Ser Magnético Connect — homologação Eduzz (somente esquema privado).
-- Pressupõe as tabelas eduzz_importacoes e eduzz_matriculas do ambiente HML.
-- Nenhuma permissão concedida a anon/authenticated; sem alteração do OAuth em produção.
alter table sm_connect_hml.eduzz_importacoes add column if not exists confirmado_em timestamptz;
alter table sm_connect_hml.eduzz_importacoes add column if not exists confirmado_por text;
alter table sm_connect_hml.eduzz_importacoes add column if not exists numero_matriculas integer;
create table if not exists sm_connect_hml.eduzz_eventos_importacao (
 id uuid primary key default gen_random_uuid(),
 lote_id uuid not null references sm_connect_hml.eduzz_importacoes(id),
 evento text not null check (evento in ('confirmacao')),
 responsavel text not null,
 observacao text not null default '',
 ocorrido_em timestamptz not null default now(),
 unique(lote_id,evento)
);
alter table sm_connect_hml.eduzz_eventos_importacao enable row level security;
revoke all on sm_connect_hml.eduzz_eventos_importacao from public,anon,authenticated;
revoke all on sm_connect_hml.eduzz_importacoes from public,anon,authenticated;
revoke all on sm_connect_hml.eduzz_matriculas from public,anon,authenticated;

create or replace function sm_connect_hml.confirmar_importacao_ficticia(p_lote_id uuid,p_responsavel text)
returns jsonb language plpgsql security invoker set search_path=''
as $$
declare b sm_connect_hml.eduzz_importacoes%rowtype;
declare c integer; n integer;
begin
 if p_responsavel is null or length(trim(p_responsavel))<3 or length(p_responsavel)>100 then
  raise exception 'Responsável inválido';
 end if;
 select * into b from sm_connect_hml.eduzz_importacoes where id=p_lote_id for update;
 if not found then raise exception 'Lote inexistente'; end if;
 if b.origem<>'eduzz_simulado' then raise exception 'Lote de origem não simulada'; end if;
 select count(*) into n from sm_connect_hml.eduzz_matriculas where lote_id=b.id;
 if n=0 then raise exception 'Lote vazio'; end if;
 if b.status='simulacao' then
  update sm_connect_hml.eduzz_importacoes
  set status='confirmada',confirmado_em=now(),confirmado_por=trim(p_responsavel),numero_matriculas=n
  where id=b.id;
  insert into sm_connect_hml.eduzz_eventos_importacao(lote_id,evento,responsavel,observacao)
  values(b.id,'confirmacao',trim(p_responsavel),'Homologação apenas, dados fictícios.');
 elsif b.status<>'confirmada' then
  raise exception 'Status inválido';
 end if;
 select count(*) into c from sm_connect_hml.eduzz_matriculas m
 where m.lote_id=b.id and m.validacao='candidata' and m.status_normalizado='ativa' and m.produto is not null;
 return jsonb_build_object('lote',b.id,'status','confirmada','matriculas',n,'candidatas',c,
 'origem','eduzz_simulado','token_gerado',false,'licenca_operacional_gerada',false);
end $$;
revoke all on function sm_connect_hml.confirmar_importacao_ficticia(uuid,text) from public,anon,authenticated;

create or replace function sm_connect_hml.simular_direito_eduzz(p_aluno_externo_id text,p_produto text)
returns boolean language sql stable security invoker set search_path=''
as $$
select exists (
 select 1 from sm_connect_hml.eduzz_matriculas m
 join sm_connect_hml.eduzz_importacoes i on i.id=m.lote_id
 where m.aluno_externo_id=p_aluno_externo_id
 and m.produto=p_produto and m.validacao='candidata'
 and m.status_normalizado='ativa' and i.status='confirmada' and i.origem='eduzz_simulado'
);
$$;
revoke all on function sm_connect_hml.simular_direito_eduzz(text,text) from public,anon,authenticated;
