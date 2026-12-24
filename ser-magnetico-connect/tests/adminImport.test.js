import test from "node:test";
import assert from "node:assert/strict";
import {confirmarCsvHml,previsualizarCsvHml} from "../services/adminImport.js";
const csv="ID Aluno;Nome do aluno;E-mail do aluno;Curso;Status\nEDZ-2001;Ana Exemplo;ana@example.invalid;DAM;Ativo";
const env={SER_MAGNETICO_HML_ADMIN_ENABLED:"true",
 SER_MAGNETICO_OAUTH_ISSUER:"https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1",
 SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_test_only"};
const sub="11111111-1111-4111-8111-111111111111";
const verify=async()=>({payload:{sub,role:"authenticated",aud:"authenticated",is_anonymous:false}});
const createJwks=()=>({});
function mockFetch(dbStatus=200,dbResponse){
 let count=0;return {get count(){return count;},fn:async(url,opts)=>{
  count++;
  if(String(url).endsWith("/auth/v1/user"))return {ok:true,json:async()=>({
   id:sub,email:"admin@example.invalid",email_confirmed_at:"2026-12-24T12:00:00Z"
  })};
  assert.match(String(url),/rpc\/sm_connect_hml_confirmar_lote_v2$/);
  const req=JSON.parse(opts.body);assert.equal(req.p_registros.length,1);
  return {status:dbStatus,ok:dbStatus===200,json:async()=>dbResponse||({
   status:"confirmado",lote_id:"22222222-2222-4222-8222-222222222222",
   somente_homologacao:true,licencas_geradas:false
  })};
 }};
}
test("preview gera hash estável e não acessa rede",()=>{
 const x=previsualizarCsvHml(csv);
 assert.match(x.hash,/^[a-f0-9]{64}$/);
 assert.equal(x.hash,previsualizarCsvHml(csv).hash);
 assert.equal(x.preview.candidatas,1);
});
test("confirma CSV fictício via token validado e RPC admin",async()=>{
 const f=mockFetch();
 const data=await confirmarCsvHml({csv,confirmHash:previsualizarCsvHml(csv).hash,
  token:"a.b.c",env,verify,createJwks,fetchImpl:f.fn});
 assert.equal(data.status,"confirmado");assert.equal(f.count,2);
});
test("gate desligado não consulta rede",async()=>{
 const f=mockFetch();
 await assert.rejects(confirmarCsvHml({csv,confirmHash:"x",token:"a.b.c",
 env:{},fetchImpl:f.fn}),{code:"admin_not_enabled"});
 assert.equal(f.count,0);
});
test("hash divergente nunca grava",async()=>{
 const f=mockFetch();
 await assert.rejects(confirmarCsvHml({csv,confirmHash:"x",token:"a.b.c",
 env,verify,createJwks,fetchImpl:f.fn}),{code:"preview_hash_mismatch"});
 assert.equal(f.count,1);
});
test("admin negado no banco impede confirmação",async()=>{
 const f=mockFetch(403);
 await assert.rejects(confirmarCsvHml({csv,confirmHash:previsualizarCsvHml(csv).hash,
 token:"a.b.c",env,verify,createJwks,fetchImpl:f.fn}),{code:"admin_not_authorized"});
});
test("dados reais são rejeitados na homologação",()=>{
 const real=csv.replace("@example.invalid","@empresa.com");
 assert.throws(()=>previsualizarCsvHml(real),{code:"fictional_records_only"});
});
test("erros de banco e resposta não confirmada falham fechados",async()=>{
 for(const f of [mockFetch(503),mockFetch(200,{status:"confirmado",lote_id:"abc"})]){
 await assert.rejects(confirmarCsvHml({csv,confirmHash:previsualizarCsvHml(csv).hash,
 token:"a.b.c",env,verify,createJwks,fetchImpl:f.fn}));
 }
});
