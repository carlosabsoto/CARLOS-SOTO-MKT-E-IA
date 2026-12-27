import test from "node:test";
import assert from "node:assert/strict";
import {consultarIdentidadeConfirmada} from "../services/verifiedIdentity.js";
const sub="11111111-1111-4111-8111-111111111111";
const issuer="https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1";
const publishableKey="sb_publishable_example_for_test_only";
const token="fake.signed.jwt";
const base={token,sub,issuer,publishableKey};
const user={id:sub,email:"  TESTE@EXAMPLE.invalid ",email_confirmed_at:"2026-12-01T10:00:00Z",is_anonymous:false};
function response(body=user,status=200){
 return async (_url,options)=>{assert.equal(options.method,"GET");assert.equal(options.headers.Authorization,"Bearer "+token);
  return {ok:status===200,json:async()=>body};
 };
}
test("confirma e-mail e sujeito com Supabase Auth",async()=>{
 const identity=await consultarIdentidadeConfirmada({...base,fetchImpl:response()});
 assert.deepEqual(identity,{userId:sub,verifiedEmail:"teste@example.invalid"});
 assert.equal(Object.isFrozen(identity),true);
});
test("rejeita troca de identidade, falta de confirmação, anônimo e email inválido",async()=>{
 const samples=[
  {...user,id:"22222222-2222-4222-8222-222222222222"},
  {...user,email_confirmed_at:null},
  {...user,is_anonymous:true},
  {...user,email:"sem-arroba"},
  {...user,email_confirmed_at:"invalid-date"}
 ];
 for(const sample of samples)await assert.rejects(
  consultarIdentidadeConfirmada({...base,fetchImpl:response(sample)}));
});
test("falha fechada em erro remoto, resposta corrompida e config insegura",async()=>{
 await assert.rejects(consultarIdentidadeConfirmada({...base,fetchImpl:response({},401)}));
 await assert.rejects(consultarIdentidadeConfirmada({...base,fetchImpl:async()=>{throw Error("offline")}}));
 await assert.rejects(consultarIdentidadeConfirmada({...base,fetchImpl:async()=>({ok:true,json:async()=>{throw Error("json")}})}));
 await assert.rejects(consultarIdentidadeConfirmada({...base,issuer:"http://example.com/auth/v1",fetchImpl:response()}));
 await assert.rejects(consultarIdentidadeConfirmada({...base,token:"invalid token",fetchImpl:response()}));
});
