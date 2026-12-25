import test from "node:test";
import assert from "node:assert/strict";
import {CONNECT_RESOURCE,configurarClienteConnect,validarClienteConnect} from "../services/connectClientPolicy.js";
const id="11111111-1111-4111-8111-111111111111";
const sub="22222222-2222-4222-8222-222222222222";
const env={SER_MAGNETICO_HML_STATIC_CLIENT_ID:id};
const claims={sub,client_id:id,aud:CONNECT_RESOURCE,role:"authenticated"};
test("um cliente OAuth atende identidades distintas sem alterar client_id",()=>{
 const c=configurarClienteConnect(env);
 assert.equal(c.clientId,id);
 for(const user of [sub,"33333333-3333-4333-8333-333333333333"])
 assert.equal(validarClienteConnect({...claims,sub:user},env).userId,user);
});
test("rejeita clientId diferente, audiência de outro plugin, anônimo e role indevida",()=>{
 const bad=[
  {...claims,client_id:sub},
  {...claims,aud:"https://ser-magnetico-mcp-dam-piloto.vercel.app/mcp-oauth"},
  {...claims,is_anonymous:true},
  {...claims,role:"anon"},
  {...claims,sub:"not-uuid"}
 ];
 for(const x of bad)assert.throws(()=>validarClienteConnect(x,env));
});
test("sem clientId fixo pré-registrado: bloqueia e não faz fallback para DCR",()=>{
 assert.throws(()=>configurarClienteConnect({}));
 assert.throws(()=>validarClienteConnect(claims,{}));
 assert.throws(()=>configurarClienteConnect({SER_MAGNETICO_HML_STATIC_CLIENT_ID:"*"}));
});

test("cliente DCR de uma conexão é reutilizado por múltiplas alunas",()=>{
 const dcr={SER_MAGNETICO_HML_CLIENT_ID:id};
 assert.equal(configurarClienteConnect(dcr).clientId,id);
 for(const user of [sub,"33333333-3333-4333-8333-333333333333"])
  assert.equal(validarClienteConnect({...claims,sub:user},dcr).userId,user);
 assert.throws(()=>validarClienteConnect({...claims,client_id:"33333333-3333-4333-8333-333333333333"},dcr));
});
