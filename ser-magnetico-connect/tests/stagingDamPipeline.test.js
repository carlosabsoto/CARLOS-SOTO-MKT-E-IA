import test from "node:test";
import assert from "node:assert/strict";
import { executarDamAutorizado } from "../services/stagingDamPipeline.js";
import { RECURSOS } from "../services/oauthBinding.js";
const client_id="b0de127c-f855-4816-94e0-99cb961aa465";
const sub="4f34e655-428a-474c-9f94-171b18ab6217";
function dependencies(license=true){
 let consultas=0,matriculas=0;
 return {
  bearerToken:"jwt-teste",
  rastreio:{cartas:[15]},
  verificarJwt:async(_token,resource)=>({sub,client_id,role:"authenticated",aud:resource}),
  obterVinculoConfiavel:async(id,resource)=>({client_id:id,recurso:resource,status:"ativo",aprovado_por_origem_confiavel:true}),
  consultarLicenca:async(_token,produto,{rpc})=>{matriculas++;assert.equal(produto,"dam-rapido");assert.equal(rpc,"sm_tenho_acesso_v2");return license;},
  consultarRastreio:async input=>{consultas++;assert.deepEqual(input,{cartas:[15]});return {success:true,curso:"dam",resultado:["Carta 15 — exemplo simulado"]};},
  get consultas(){return consultas;},get matriculas(){return matriculas;}
 };
}
test("DAM licenciado: consulta catálogo somente após autenticação e matrícula",async()=>{
 const d=dependencies();const r=await executarDamAutorizado(d);
 assert.equal(r.status,200);assert.equal(r.codigo,"RASTREIO_CONCLUIDO");assert.equal(d.consultas,1);assert.equal(d.matriculas,1);
});
test("DAM não adquirido ou vencido: zero consultas ao catálogo",async()=>{
 const d=dependencies(false);const r=await executarDamAutorizado(d);
 assert.equal(r.codigo,"SEM_LICENCA_VIGENTE");assert.equal(d.consultas,0);
});
test("token inválido: nega sem testar matrícula e sem consultar conteúdo",async()=>{
 const d=dependencies();d.verificarJwt=async()=>{throw Error("assinatura")};
 const r=await executarDamAutorizado(d);assert.equal(r.codigo,"NAO_AUTORIZADO");assert.equal(d.matriculas,0);assert.equal(d.consultas,0);
});
test("vínculo OAuth a outra IA: zero consultas DAM",async()=>{
 const d=dependencies();d.obterVinculoConfiavel=async()=>({client_id,recurso:RECURSOS["bio-pet"],status:"ativo",aprovado_por_origem_confiavel:true});
 const r=await executarDamAutorizado(d);assert.equal(r.status,403);assert.equal(d.consultas,0);
});
test("falha de banco: não permite nem consulta catálogo",async()=>{
 const d=dependencies();d.consultarLicenca=async()=>{throw Error("database down")};
 const r=await executarDamAutorizado(d);assert.equal(r.status,503);assert.equal(d.consultas,0);
});
test("falha do agregador: erro contido sem vazamento de exceção",async()=>{
 const d=dependencies();d.consultarRastreio=async()=>{throw Error("private api token=segredo")};
 const r=await executarDamAutorizado(d);assert.equal(r.status,502);assert.ok(!JSON.stringify(r).includes("segredo"));
});
