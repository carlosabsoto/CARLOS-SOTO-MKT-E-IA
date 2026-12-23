import test from "node:test";
import assert from "node:assert/strict";
import { consultarDamComLicenca } from "../services/damOfficialBridge.js";
import { RECURSOS } from "../services/oauthBinding.js";
const client_id="b0de127c-f855-4816-94e0-99cb961aa465";
const sub="4f34e655-428a-474c-9f94-171b18ab6217";
function base(licenca=true){
 let requests=0;
 return {
  bearerToken:"token-verificado-apenas-no-mock",
  rastreio:{cartas:[15],areasSistemicas:[1]},
  verificarJwt:async(token,resource)=>({sub,client_id,role:"authenticated",aud:resource}),
  obterVinculoConfiavel:async(id,recurso)=>({client_id:id,recurso,status:"ativo",aprovado_por_origem_confiavel:true}),
  consultarLicenca:async()=>licenca,
  fetchConteudo:async(_url,options)=>{
    requests++;
    const payload=JSON.parse(options.body);
    assert.equal(payload.curso,"dam");
    assert.deepEqual(payload.dados.cartas,[15]);
    return {ok:true,json:async()=>({success:true,curso:"dam",resultado:["Bloco original ","em partes"]})};
  },
  get requests(){return requests}
 };
}
test("DAM autorizado usa o núcleo oficial de consulta e recompõe o texto",async()=>{
 const x=base(true);
 const result=await consultarDamComLicenca(x);
 assert.equal(result.status,200);
 assert.deepEqual(result.resultado,{curso:"dam",conteudo:"Bloco original em partes"});
 assert.equal(x.requests,1);
});
test("DAM sem licença não faz requisição HTTP ao agregador oficial",async()=>{
 const x=base(false);
 const result=await consultarDamComLicenca(x);
 assert.equal(result.codigo,"SEM_LICENCA_VIGENTE");
 assert.equal(x.requests,0);
});
test("token de PET não alcança o agregador oficial DAM",async()=>{
 const x=base(true);
 x.obterVinculoConfiavel=async()=>({client_id,recurso:RECURSOS["bio-pet"],status:"ativo",aprovado_por_origem_confiavel:true});
 const result=await consultarDamComLicenca(x);
 assert.equal(result.status,403);
 assert.equal(x.requests,0);
});
