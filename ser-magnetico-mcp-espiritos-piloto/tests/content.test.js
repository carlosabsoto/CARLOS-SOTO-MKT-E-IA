import test from "node:test";
import assert from "node:assert/strict";
import { prepararEspiritos, consultarEspiritos } from "../services/content.js";
import { configuracaoOAuth, validarOAuth } from "../services/oauthGate.js";

test("Espíritos: seis categorias e duplicatas",()=>{
 const obj=prepararEspiritos({portais:[1,1],pactos:[1],espiritos:[1],energias:[1],associacoes:[1],miasmas:[1]});
 assert.equal(obj.curso,"espiritos-miasmas");
 assert.deepEqual(obj.dados.portais,[1]);
 assert.deepEqual(obj.dados.mantras,[]);
});
test("Espíritos: rejeita código inválido",()=>assert.throws(()=>prepararEspiritos({portais:[-1]})));
test("Espíritos: consulta integral",async()=>{
 const mock=async(url,req)=>{assert.equal(JSON.parse(req.body).curso,"espiritos-miasmas");return{ok:true,json:async()=>({success:true,curso:"espiritos-miasmas",resultado:["a","b"]})};};
 const x=await consultarEspiritos({portais:[1]},{fetchImpl:mock});assert.deepEqual(x.resultado,["a","b"]);
});
test("Espíritos: cliente e usuário devem ser autorizados",async()=>{
 const env={SER_MAGNETICO_OAUTH_ISSUER:"https://auth.example.com",SER_MAGNETICO_OAUTH_JWKS_URL:"https://auth.example.com/jwks",SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS:"cliente-test",SER_MAGNETICO_OAUTH_ALLOWED_SUBS:"usuario-test"};
 const cfg=configuracaoOAuth(env);
 await assert.rejects(validarOAuth({authorization:"Bearer fake"},cfg,async()=>({sub:"usuario-test",role:"authenticated",client_id:"outro"})),{status:403});
 assert.deepEqual(await validarOAuth({authorization:"Bearer fake"},cfg,async()=>({sub:"usuario-test",role:"authenticated",client_id:"cliente-test"})),{sub:"usuario-test"});
});
