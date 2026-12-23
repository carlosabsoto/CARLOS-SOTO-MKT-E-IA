import test from "node:test";
import assert from "node:assert/strict";
import { prepararBioPet, consultarBioPet } from "../services/content.js";
import { configuracaoOAuth, validarOAuth } from "../services/oauthGate.js";

test("PET: pares, sistema e duplicatas",()=>{
 const obj=prepararBioPet({paresEmocionais:[15,1,15],reservatorios:[3],paresSistema:[{sistema:1,par:4},{sistema:1,par:3}]});
 assert.equal(obj.curso,"bio-animal");
 assert.deepEqual(obj.dados.paresEmocionais,[1,15]);
 assert.deepEqual(obj.dados.sistemas,[1]);
 assert.deepEqual(obj.dados.paresSistema,[{sistema:1,par:3},{sistema:1,par:4}]);
});
test("PET: rejeita código inválido",()=>assert.throws(()=>prepararBioPet({paresEmocionais:[0]})));
test("PET: consulta mantém segmentos originais",async()=>{
 const mock=async(url,req)=>{assert.equal(JSON.parse(req.body).curso,"bio-animal");return{ok:true,json:async()=>({success:true,curso:"bio-animal",resultado:["primeiro","segundo"]})};};
 const x=await consultarBioPet({paresEmocionais:[1]},{fetchImpl:mock});
 assert.deepEqual(x.resultado,["primeiro","segundo"]);
});
test("PET: cliente e usuário devem ser autorizados",async()=>{
 const env={SER_MAGNETICO_OAUTH_ISSUER:"https://auth.example.com",SER_MAGNETICO_OAUTH_JWKS_URL:"https://auth.example.com/jwks",SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS:"cliente-test",SER_MAGNETICO_OAUTH_ALLOWED_SUBS:"usuario-test"};
 const cfg=configuracaoOAuth(env);
 await assert.rejects(validarOAuth({authorization:"Bearer fake"},cfg,async()=>({sub:"usuario-test",role:"authenticated",client_id:"outro"})),{status:403});
 await assert.rejects(validarOAuth({authorization:"Bearer fake"},cfg,async()=>({sub:"outro",role:"authenticated",client_id:"cliente-test"})),{status:403});
 assert.deepEqual(await validarOAuth({authorization:"Bearer fake"},cfg,async()=>({sub:"usuario-test",role:"authenticated",client_id:"cliente-test"})),{sub:"usuario-test"});
});
