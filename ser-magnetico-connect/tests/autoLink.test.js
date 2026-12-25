import test from "node:test";
import assert from "node:assert/strict";
import {vincularMatriculaDaSessao} from "../services/autoLink.js";
const sub="11111111-1111-4111-8111-111111111111";
const base={
 token:"a.b.c",sub,issuer:"https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1",
 publishableKey:"sb_publishable_test_only"
};
function validFetch(){return async()=>({ok:true,json:async()=>({
 id:sub,email:" ANA.EXEMPLO@example.invalid ",email_confirmed_at:"2026-12-01T10:00:00Z",
 is_anonymous:false
})});}
test("vincula só a identidade confirmada pela conta Supabase",async()=>{
 let called=0;
 const v=await vincularMatriculaDaSessao({...base,fetchImpl:validFetch(),
  executarVinculo:async ({authUserId,verifiedEmail})=>{
   called++;assert.equal(authUserId,sub);assert.equal(verifiedEmail,"ana.exemplo@example.invalid");
   return {vinculado:true,user_id:sub,aluno:"EDZ-1001",origem:"eduzz_simulado"};
  }});
 assert.equal(called,1);assert.equal(v.userId,sub);
});
test("falha antes do vínculo se email não confirmado ou sub divergente",async()=>{
 let called=0;const executarVinculo=async()=>{called++;return {}};
 for(const user of [
  {id:sub,email:"a@example.invalid",email_confirmed_at:null},
  {id:"22222222-2222-4222-8222-222222222222",email:"a@example.invalid",email_confirmed_at:"2026-12-01"}
 ]){
  await assert.rejects(vincularMatriculaDaSessao({...base,
   fetchImpl:async()=>({ok:true,json:async()=>user}),executarVinculo}));
 }
 assert.equal(called,0);
});
test("não aceita vínculo para outra conta nem resposta ambígua",async()=>{
 for(const data of [
  {vinculado:true,user_id:"22222222-2222-4222-8222-222222222222",aluno:"EDZ-1001",origem:"eduzz_simulado"},
  {vinculado:true,user_id:sub,aluno:"EDZ-1001",origem:"desconhecida"},
  {vinculado:false,user_id:sub,aluno:"EDZ-1001",origem:"eduzz_simulado"}
 ]){
  await assert.rejects(vincularMatriculaDaSessao({
   ...base,fetchImpl:validFetch(),executarVinculo:async()=>data}));
 }
});
test("adaptador privado é obrigatório",async()=>{
 await assert.rejects(vincularMatriculaDaSessao({...base,fetchImpl:validFetch()}));
});
