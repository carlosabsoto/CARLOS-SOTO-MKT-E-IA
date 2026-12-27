import test from "node:test";
import assert from "node:assert/strict";
import { decidirAcesso } from "../services/accessGate.js";
import { RECURSOS } from "../services/oauthBinding.js";
const client_id="b0de127c-f855-4816-94e0-99cb961aa465";
const sub="4f34e655-428a-474c-9f94-171b18ab6217";
function setup(produto="dam-rapido", ok=true) {
 const recurso=RECURSOS[produto];
 let chamadas=0;
 return {
  bearerToken:"jwt-mock",
  produto,
  verificarJwt:async(token,aud)=>{
   assert.equal(token,"jwt-mock");assert.equal(aud,recurso);
   return {sub,client_id,role:"authenticated",aud};
  },
  obterVinculoConfiavel:async(id,aud)=>({client_id:id,recurso:aud,status:"ativo",aprovado_por_origem_confiavel:true}),
  consultarLicenca:async(token,course,opts)=>{chamadas++;assert.equal(opts.rpc,"sm_tenho_acesso_v2");assert.equal(course,produto);return ok;},
  get chamadas(){return chamadas;}
 };
}
test("cara crachá conversa: DAM liberado e mensagem pronta",async()=>{
 const c=setup();
 const r=await decidirAcesso(c);
 assert.equal(r.liberado,true);assert.equal(r.codigo,"ACESSO_LIBERADO");assert.match(r.mensagem,/Pode enviar seu rastreio/);
 assert.equal(c.chamadas,1);
});
test("compra apenas DAM não abre PET",async()=>{
 const c=setup("bio-pet",false);
 const r=await decidirAcesso(c);assert.equal(r.codigo,"SEM_LICENCA_VIGENTE");assert.equal(c.chamadas,1);
});
test("licença vencida ou suspensa: negar",async()=>{
 const r=await decidirAcesso(setup("dam-rapido",false));assert.equal(r.liberado,false);assert.equal(r.status,403);
});
test("vínculo em outra IA: negar ANTES de consultar licença",async()=>{
 const c=setup();
 c.obterVinculoConfiavel=async()=>({client_id,recurso:RECURSOS["bio-pet"],status:"ativo",aprovado_por_origem_confiavel:true});
 const r=await decidirAcesso(c);assert.equal(r.codigo,"NAO_AUTORIZADO");assert.equal(c.chamadas,0);
});
test("token inválido ou sem autorização: negar ANTES de consultar licença",async()=>{
 const c=setup();
 c.verificarJwt=async()=>{throw new Error("bad signature")};
 const r=await decidirAcesso(c);assert.equal(r.codigo,"NAO_AUTORIZADO");assert.equal(c.chamadas,0);
});
test("falha na matrícula não libera e não disfarça como falta de compra",async()=>{
 const c=setup();c.consultarLicenca=async()=>{throw new Error("timeout")};
 const r=await decidirAcesso(c);assert.equal(r.codigo,"VERIFICACAO_INDISPONIVEL");assert.equal(r.status,503);
});
test("produto adulterado rejeitado sem chamar verificações",async()=>{
 const c=setup();c.produto="imaginario";
 const r=await decidirAcesso(c);assert.equal(r.codigo,"PRODUTO_INVALIDO");assert.equal(c.chamadas,0);
});
test("cada produto do combo é avaliado individualmente",async()=>{
 for(const product of Object.keys(RECURSOS)){
  const c=setup(product,true);const r=await decidirAcesso(c);
  assert.equal(r.codigo,"ACESSO_LIBERADO");assert.equal(c.chamadas,1);
 }
});
