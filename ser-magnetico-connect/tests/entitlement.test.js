import test from "node:test";
import assert from "node:assert/strict";
import { consultarPermissao } from "../services/entitlement.js";
const env={SER_MAGNETICO_OAUTH_ISSUER:"https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1",SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_testing"};
test("autoriza apenas booleano true validado pelo Supabase",async()=>{
 const fetchImpl=async(uri,req)=>{assert.match(uri,/rpc\/sm_tenho_acesso$/);assert.deepEqual(JSON.parse(req.body),{p_produto:"dam-rapido"});return {ok:true,json:async()=>true}};
 assert.equal(await consultarPermissao("test-token","dam-rapido",{env,fetchImpl}),true);
});
test("nega matrícula inativa",async()=>{
 assert.equal(await consultarPermissao("test-token","dam-rapido",{env,fetchImpl:async()=>({ok:true,json:async()=>false})}),false);
});
test("falha fechada em erro remoto ou corpo inválido",async()=>{
 await assert.rejects(consultarPermissao("test-token","dam-rapido",{env,fetchImpl:async()=>({ok:false})}));
 await assert.rejects(consultarPermissao("test-token","dam-rapido",{env,fetchImpl:async()=>({ok:true,json:async()=>({})})}));
});
test("não consulta produtos não permitidos nem tokens inválidos",async()=>{
 await assert.rejects(consultarPermissao("test-token","../../../oops",{env}));
 await assert.rejects(consultarPermissao("Bearer teste","dam-rapido",{env}));
});
