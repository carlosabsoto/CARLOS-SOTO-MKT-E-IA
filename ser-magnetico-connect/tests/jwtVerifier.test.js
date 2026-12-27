import test from "node:test";
import assert from "node:assert/strict";
import { verificarTokenMcp,configurarVerificador } from "../services/jwtVerifier.js";
import { RECURSOS } from "../services/oauthBinding.js";
const issuer="https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1";
const env={SER_MAGNETICO_OAUTH_ISSUER:issuer,SER_MAGNETICO_OAUTH_JWKS_URL:issuer+"/.well-known/jwks.json"};
const recurso=RECURSOS["dam-rapido"];
const payload={sub:"4f34e655-428a-474c-9f94-171b18ab6217",client_id:"b0de127c-f855-4816-94e0-99cb961aa465",role:"authenticated",aud:recurso,iss:issuer};
const criarJwks=()=>({teste:true});
const verificar=async(_token,_jwks,op)=>{assert.equal(op.audience,recurso);assert.equal(op.issuer,issuer);assert.deepEqual(op.algorithms,["RS256","ES256"]);return {payload};};
test("verifica audience exata e retorna identidade segura",async()=>{
 const result=await verificarTokenMcp("token-teste",recurso,{env,criarJwks,verificar});
 assert.equal(result.sub,payload.sub);assert.equal(result.client_id,payload.client_id);
});
test("nega token de outra IA mesmo com assinatura válida",async()=>{
 await assert.rejects(verificarTokenMcp("token-teste",RECURSOS["bio-pet"],{env,criarJwks,verificar:async()=>({payload})}));
});
test("nega token sem client_id ou usuário anônimo",async()=>{
 await assert.rejects(verificarTokenMcp("token-teste",recurso,{env,criarJwks,verificar:async()=>({payload:{...payload,client_id:null}})}));
 await assert.rejects(verificarTokenMcp("token-teste",recurso,{env,criarJwks,verificar:async()=>({payload:{...payload,is_anonymous:true}})}));
});
test("nega assinatura inválida e recurso não reconhecido",async()=>{
 await assert.rejects(verificarTokenMcp("token-teste",recurso,{env,criarJwks,verificar:async()=>{throw new Error("assinatura");}}));
 await assert.rejects(verificarTokenMcp("token-teste","https://example.com/other",{env,criarJwks,verificar}));
});
test("rejeita configurações de issuer e jwks inconsistentes",()=>{
 assert.throws(()=>configurarVerificador({...env,SER_MAGNETICO_OAUTH_JWKS_URL:"https://example.com/jwks"}));
});
