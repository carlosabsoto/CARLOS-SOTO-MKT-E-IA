import test from "node:test";
import assert from "node:assert/strict";
import { registrarClienteDaIa,validarSolicitacaoDcr } from "../services/clientRegistration.js";
import { RECURSOS } from "../services/oauthBinding.js";
const id="b0de127c-f855-4816-94e0-99cb961aa465";
const redirect="https://chatgpt.com/connector/oauth/VvXUU2rTLApO";
const solicitacao={redirect_uris:[redirect],token_endpoint_auth_method:"none",grant_types:["authorization_code"],response_types:["code"],scope:"openid"};
test("aceita callback ChatGPT estrito e descarta campos externos",()=>{
 const x=validarSolicitacaoDcr({...solicitacao, client_name:"texto arbitrário"});
 assert.equal(x.redirect_uris[0],redirect);assert.equal(x.client_name,"ChatGPT — Ser Magnético");
});
test("nega redirect que simula domínio ChatGPT",()=>{
 for(const uri of ["http://chatgpt.com/connector/oauth/VvXUU2rTLApO",
 "https://chatgpt.com.evil.com/connector/oauth/VvXUU2rTLApO",
 "https://chatgpt.com@evil.com/connector/oauth/VvXUU2rTLApO",
 "https://chatgpt.com/connector/oauth/a?token=x",
 "https://chatgpt.com/connector/oauth/a#frag",
 "https://evil.com/connector/oauth/VvXUU2rTLApO"]) {
  assert.throws(()=>validarSolicitacaoDcr({...solicitacao,redirect_uris:[uri]}));
 }
});
test("nega alteração de resource e client_id pelo solicitante",()=>{
 assert.throws(()=>validarSolicitacaoDcr({...solicitacao,resource:RECURSOS["bio-pet"]}));
 assert.throws(()=>validarSolicitacaoDcr({...solicitacao,client_id:id}));
});
test("nega fluxo de senha, client_secret e callback múltiplo",()=>{
 assert.throws(()=>validarSolicitacaoDcr({...solicitacao,grant_types:["password"]}));
 assert.throws(()=>validarSolicitacaoDcr({...solicitacao,client_secret:"abc"}));
 assert.throws(()=>validarSolicitacaoDcr({...solicitacao,redirect_uris:[redirect,redirect]}));
});
test("DAM vinculado somente ao recurso do servidor e resposta comprovada",async()=>{
 let vinculo;
 const out=await registrarClienteDaIa({
  produto:"dam-rapido",solicitacao,
  criarCliente:async p=>({client_id:id,redirect_uris:p.redirect_uris}),
  gravarVinculo:async b=>{vinculo=b;return true;},
  cancelarCliente:async()=>{throw Error("não deveria revogar");}
 });
 assert.equal(out.client_id,id);
 assert.equal(vinculo.recurso,RECURSOS["dam-rapido"]);
 assert.equal(vinculo.origem,"dcr_chatgpt_gateway");
});
test("PET jamais herda audiência DAM",async()=>{
 let vinculo;
 await registrarClienteDaIa({
  produto:"bio-pet",solicitacao,
  criarCliente:async p=>({client_id:id,redirect_uris:p.redirect_uris}),
  gravarVinculo:async b=>{vinculo=b;return true;},
  cancelarCliente:async()=>{}
 });
 assert.equal(vinculo.recurso,RECURSOS["bio-pet"]);
});
test("falha de persistência revoga cliente e nega acesso",async()=>{
 let revogado;
 await assert.rejects(registrarClienteDaIa({
  produto:"dam-rapido",solicitacao,
  criarCliente:async p=>({client_id:id,redirect_uris:p.redirect_uris}),
  gravarVinculo:async()=>false,
  cancelarCliente:async id=>{revogado=id;}
 }));
 assert.equal(revogado,id);
});
test("resposta DCR adulterada nunca recebe vínculo",async()=>{
 let gravado=false;
 await assert.rejects(registrarClienteDaIa({
  produto:"dam-rapido",solicitacao,
  criarCliente:async()=>({client_id:id,redirect_uris:["https://chatgpt.com/connector/oauth/OutroCliente"]}),
  gravarVinculo:async()=>{gravado=true;return true;},
  cancelarCliente:async()=>{}
 }));
 assert.equal(gravado,false);
});

test("aceita callback estável oficial ChatGPT sem ampliar os demais domínios",()=>{
 const uri="https://chatgpt.com/connector_platform_oauth_redirect";
 const result=validarSolicitacaoDcr({...solicitacao,redirect_uris:[uri]});
 assert.deepEqual(result.redirect_uris,[uri]);
 for(const bad of ["https://chatgpt.com/connector_platform_oauth_redirect?x=1","https://chatgpt.com.evil.com/connector_platform_oauth_redirect"]) {
  assert.throws(()=>validarSolicitacaoDcr({...solicitacao,redirect_uris:[bad]}));
 }
});
