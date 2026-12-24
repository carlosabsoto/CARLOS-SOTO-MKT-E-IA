import test from "node:test";
import assert from "node:assert/strict";
import {autorizarProduto,autorizarDam} from "../services/stagingAccess.js";
test("quatro produtos são conhecidos mas gateway permanece fechado sem ativação",async()=>{
 for(const produto of ["bio-humano","dam-rapido","bio-pet","espiritos-miasmas"]){
  const r=await autorizarProduto({produto,token:"irrelevante",env:{}});
  assert.deepEqual(r,{status:503,error:"gate_not_activated"});
 }
 assert.deepEqual(await autorizarDam({token:"irrelevante",env:{}}),
  {status:503,error:"gate_not_activated"});
});
test("produto arbitrário não entra na consulta",async()=>{
 let fetchCount=0;
 const r=await autorizarProduto({produto:"outro",token:"irrelevante",env:{},
  fetchImpl:async()=>{fetchCount++;throw Error("should not fetch");}});
 assert.equal(r.status,403);assert.equal(fetchCount,0);
});
test("sem cliente estático homologado não consulta identidade nem licença",async()=>{
 let fetchCount=0;
 const r=await autorizarProduto({
  produto:"bio-humano",token:"a.b.c",
  env:{SER_MAGNETICO_HML_GATE_ENABLED:"true",
   SER_MAGNETICO_OAUTH_ISSUER:"https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1",
   SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_testing_only"},
  fetchImpl:async()=>{fetchCount++;throw Error("should not fetch");}
 });
 assert.deepEqual(r,{status:503,error:"connect_static_client_not_configured"});
 assert.equal(fetchCount,0);
});
