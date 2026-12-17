import test from "node:test";
import assert from "node:assert/strict";
import { configuracaoDescobertaOAuth, configuracaoOAuth, validarOAuth, metadataRecurso } from "../services/oauthGate.js";
import { consultarDireitoDam } from "../services/entitlementDam.js";
import { criarServidorDam } from "../api/mcp-oauth.js";

const env={
  SER_MAGNETICO_OAUTH_ISSUER:"https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1",
  SER_MAGNETICO_OAUTH_JWKS_URL:"https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1/.well-known/jwks.json",
  SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS:"dam-client-ok",
  SER_MAGNETICO_OAUTH_ALLOWED_SUBS:"aluna-homologacao"
};
test("DAM tem audiência e metadata isoladas do Bio Humano",()=>{
  const discovery=configuracaoDescobertaOAuth(env);
  const cfg=configuracaoOAuth(env);
  assert.equal(discovery.resource,"https://ser-magnetico-mcp-dam-piloto.vercel.app/mcp-oauth");
  assert.deepEqual(metadataRecurso(discovery).authorization_servers,[env.SER_MAGNETICO_OAUTH_ISSUER]);
  assert.equal(cfg.audience,discovery.resource);
});
test("DAM exige a própria lista de clientes OAuth",()=>{
  assert.throws(()=>configuracaoOAuth({...env,SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS:""}),/clientes OAuth/);
});
test("não aceita outro client_id nem outra usuária", async()=>{
  const cfg=configuracaoOAuth(env);
  await assert.rejects(validarOAuth({authorization:"Bearer mock.jwt"},cfg,async()=>({
    sub:"aluna-homologacao",role:"authenticated",client_id:"bio-client"
  })),/não autorizado/);
  await assert.rejects(validarOAuth({authorization:"Bearer mock.jwt"},cfg,async()=>({
    sub:"outra-aluna",role:"authenticated",client_id:"dam-client-ok"
  })),/não autorizado/);
});
test("consulta no Supabase o produto DAM e nega sem matrícula ativa",async()=>{
  const envDb={...env,SER_MAGNETICO_ACCESS_MODE:"database",SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_testing_only"};
  let chamada=0;
  const status=await consultarDireitoDam("mock.jwt.token",{
    env:envDb,fetchImpl:async(url,options)=>{
      chamada++;
      assert.match(url,/\/rpc\/sm_tenho_acesso$/);
      assert.deepEqual(JSON.parse(options.body),{p_produto:"dam-rapido"});
      return {ok:true,json:async()=>false};
    }
  });
  assert.equal(status,false);
  assert.equal(chamada,1);
});
test("MCP DAM registra ferramenta própria com anotação de somente leitura", async()=>{
  const server=criarServidorDam();
  try {
    const items=server._registeredTools;
    assert.ok(items?.executarRastreioDAM);
    const a=items.executarRastreioDAM.annotations;
    assert.equal(a.readOnlyHint,true);
    assert.equal(a.destructiveHint,false);
    assert.equal(a.openWorldHint,false);
  } finally {await server.close();}
});
