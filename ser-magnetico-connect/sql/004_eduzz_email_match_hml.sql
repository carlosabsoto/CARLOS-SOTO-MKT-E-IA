-- HML ONLY. Invocação interna por backend confiável; não expor como RPC pública.
-- O argumento de e-mail deve ser derivado de Supabase Auth /user, após JWT verificado.
create or replace function sm_connect_hml.vincular_email_verificado_ficticio(
 p_auth_user_id uuid,p_email_verificado text
) returns jsonb language plpgsql security invoker set search_path=''
as $$
declare v_email text; v_aluno text; v_total integer;
begin
 if p_auth_user_id is null or p_email_verificado is null then
   raise exception 'Identidade não verificada';
 end if;
 v_email:=lower(trim(p_email_verificado));
 if length(v_email)>254 or v_email !~ '^[^[:space:]@,;]+@[^[:space:]@,;]+\.[^[:space:]@,;]+$' then
   raise exception 'E-mail não verificado';
 end if;
 select count(distinct m.aluno_externo_id), min(m.aluno_externo_id)
 into v_total,v_aluno
 from sm_connect_hml.eduzz_matriculas m
 join sm_connect_hml.eduzz_importacoes i on i.id=m.lote_id
 where lower(trim(m.email_ficticio))=v_email and i.status='confirmada'
 and i.origem='eduzz_simulado';
 if v_total<>1 then raise exception 'Cadastro ausente ou ambíguo, exige revisão'; end if;
 if exists(
   select 1 from sm_connect_hml.eduzz_matriculas m
   join sm_connect_hml.eduzz_importacoes i on i.id=m.lote_id
   where m.aluno_externo_id=v_aluno and lower(trim(m.email_ficticio))<>v_email
   and i.status='confirmada'
 ) then raise exception 'Matrícula com e-mails divergentes'; end if;
 if exists(
   select 1 from sm_connect_hml.eduzz_identidades v
   where (v.aluno_externo_id=v_aluno and v.auth_user_id<>p_auth_user_id)
      or (v.auth_user_id=p_auth_user_id and v.aluno_externo_id<>v_aluno)
 ) then raise exception 'Vínculo existente conflitante'; end if;
 insert into sm_connect_hml.eduzz_identidades(
  aluno_externo_id,auth_user_id,comprovacao,confirmado_por)
 values(v_aluno,p_auth_user_id,'oauth_email_verificado','homologacao-email-conferido')
 on conflict(aluno_externo_id) do nothing;
 return jsonb_build_object('vinculado',true,'aluno',v_aluno,'user_id',p_auth_user_id,'origem','eduzz_simulado');
end;
$$;
revoke all on function sm_connect_hml.vincular_email_verificado_ficticio(uuid,text) from public,anon,authenticated;
