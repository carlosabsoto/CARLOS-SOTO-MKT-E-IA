import test from "node:test";
import assert from "node:assert/strict";
import { consultarDireitoBioHumano } from "../services/entitlementBioHumano.js";
import { configuracaoOAuth, validarOAuth } from "../services/oauthGate.js";

const env = {
  SER_MAGNETICO_ACCESS_MODE: "database",
  SER_MAGNETICO_OAUTH_ISSUER: "https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1",
  SER_MAGNETICO_OAUTH_JWKS_URL: "https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1/.well-known/jwks.json",
  SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_testing_only",
  SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS: "client-ok"
};

test("modo database permite validar identidade sem allowlist estática de usuárias", async () => {
  const cfg = configuracaoOAuth(env);
  assert.equal(cfg.mode,"database");
  const verified = await validarOAuth({authorization:"Bearer testing-token"},cfg,async()=>({
    sub:"aluna-2",role:"authenticated",client_id:"client-ok"
  }));
  assert.equal(verified.sub,"aluna-2");
});
test("modo database ainda rejeita aplicativos OAuth externos",async()=>{
  const cfg = configuracaoOAuth(env);
  await assert.rejects(validarOAuth({authorization:"Bearer testing-token"},cfg,async()=>({
    sub:"aluna-2",role:"authenticated",client_id:"outro-app"
  })),/não autorizado/);
});
test("consulta da matrícula com JWT da própria aluna, nunca service role",async()=>{
  let calls=0;
  const allowed=await consultarDireitoBioHumano("mock.jwt.token",{
    env,fetchImpl:async(url,opts)=>{
      calls++;
      assert.equal(url,"https://pvcznpxxjqczynrpkusl.supabase.co/rest/v1/rpc/sm_tenho_acesso");
      assert.equal(opts.headers.Authorization,"Bearer mock.jwt.token");
      assert.equal(opts.headers.apikey,env.SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY);
      assert.deepEqual(JSON.parse(opts.body),{p_produto:"bio-humano"});
      return {ok:true,json:async()=>true};
    }
  });
  assert.equal(calls,1);
  assert.equal(allowed,true);
});
test("matrícula suspensa é negada",async()=>{
  const allowed=await consultarDireitoBioHumano("mock.jwt.token",{env,fetchImpl:async()=>({ok:true,json:async()=>false})});
  assert.equal(allowed,false);
});
test("falha na consulta é fechada: nunca autoriza automaticamente",async()=>{
  await assert.rejects(consultarDireitoBioHumano("mock.jwt.token",{env,fetchImpl:async()=>({ok:false,status:503})}),/Falha/);
  await assert.rejects(consultarDireitoBioHumano("mock.jwt.token",{env:{...env,SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY:""}}),/não configurada/);
  await assert.rejects(consultarDireitoBioHumano("mock.jwt.token",{env:{...env,SER_MAGNETICO_ACCESS_MODE:"static"}}),/não ativado/);
  await assert.rejects(consultarDireitoBioHumano("mock.jwt.token",{env,fetchImpl:async()=>({ok:true,json:async()=>({allowed:true})})}),/inesperada/);
});
