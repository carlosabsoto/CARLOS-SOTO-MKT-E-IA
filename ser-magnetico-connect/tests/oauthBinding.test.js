import test from "node:test";
import assert from "node:assert/strict";
import {validarVinculoOAuth,RECURSOS} from "../services/oauthBinding.js";
const claims={sub:"4f34e655-428a-474c-9f94-171b18ab6217",client_id:"b0de127c-f855-4816-94e0-99cb961aa465",role:"authenticated",aud:RECURSOS["dam-rapido"]};
const ok={client_id:claims.client_id,recurso:RECURSOS["dam-rapido"],status:"ativo",aprovado_por_origem_confiavel:true};
test("aceita cliente com vínculo aprovado exclusivamente ao DAM",()=>{
  assert.equal(validarVinculoOAuth(claims,ok,RECURSOS["dam-rapido"]).recurso,RECURSOS["dam-rapido"]);
});
test("nega cliente novo sem vínculo, mesmo com UUID válido",()=>{
  assert.throws(()=>validarVinculoOAuth(claims,null,RECURSOS["dam-rapido"]));
});
test("nega cruzamento DAM -> Bio PET, inclusive com token DAM válido",()=>{
  assert.throws(()=>validarVinculoOAuth(claims,ok,RECURSOS["bio-pet"]));
});
test("nega token sem audiência específica",()=>{
  assert.throws(()=>validarVinculoOAuth({...claims,aud:"authenticated"},ok,RECURSOS["dam-rapido"]));
});
test("nega cliente desativado ou não aprovado",()=>{
  assert.throws(()=>validarVinculoOAuth(claims,{...ok,status:"revogado"},RECURSOS["dam-rapido"]));
  assert.throws(()=>validarVinculoOAuth(claims,{...ok,aprovado_por_origem_confiavel:false},RECURSOS["dam-rapido"]));
});
test("nega client_id diferente, role anon e recurso desconhecido",()=>{
  assert.throws(()=>validarVinculoOAuth({...claims,role:"anon"},ok,RECURSOS["dam-rapido"]));
  assert.throws(()=>validarVinculoOAuth({...claims,client_id:"00000000-0000-4000-8000-000000000000"},ok,RECURSOS["dam-rapido"]));
  assert.throws(()=>validarVinculoOAuth(claims,ok,"https://exemplo.invalid/mcp"));
});
