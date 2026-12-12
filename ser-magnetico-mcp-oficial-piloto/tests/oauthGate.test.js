import test from "node:test";
import assert from "node:assert/strict";
import { configuracaoOAuth, metadataRecurso, validarOAuth, oauthChallenge } from "../services/oauthGate.js";

const env = {
  SER_MAGNETICO_OAUTH_ISSUER: "https://auth.example.com/oauth",
  SER_MAGNETICO_OAUTH_JWKS_URL: "https://auth.example.com/.well-known/jwks.json",
  SER_MAGNETICO_OAUTH_ALLOWED_SUBS: "aluna-123, aluna-456",
  SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS: "chatgpt-test-client"
};

test("fail closed quando issuer, JWKS ou allowlist não estão configurados",()=>{
  assert.throws(()=>configuracaoOAuth({}),/ausente/);
  assert.throws(()=>configuracaoOAuth({...env,SER_MAGNETICO_OAUTH_ALLOWED_SUBS:""}),/ausente/);
  assert.throws(()=>configuracaoOAuth({...env,SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS:""}),/ausente/);
  assert.throws(()=>configuracaoOAuth({...env,SER_MAGNETICO_OAUTH_JWKS_URL:"http:\/\/inseguro.com"}),/HTTPS/);
});
test("publica somente metadados sem credenciais",()=>{
  const cfg=configuracaoOAuth(env);
  const metadata=metadataRecurso(cfg);
  assert.equal(metadata.resource,"https://ser-magnetico-mcp-oficial-piloto.vercel.app/mcp-oauth");
  assert.deepEqual(metadata.authorization_servers,["https://auth.example.com/oauth"]);
  assert.match(oauthChallenge(cfg),/resource_metadata=/);
});
test("não aceita chamadas sem Bearer",async()=>{
  const cfg=configuracaoOAuth(env);
  await assert.rejects(validarOAuth({},cfg),/ausente/);
});
test("recusa token de usuário não autorizado",async()=>{
  const cfg=configuracaoOAuth(env);
  await assert.rejects(validarOAuth({authorization:"Bearer abc"},cfg,async()=>({sub:"intruso",role:"authenticated",client_id:"chatgpt-test-client"})),/não autorizado/);
});
test("permite apenas usuário explicitamente autorizado após verificação",async()=>{
  const cfg=configuracaoOAuth(env);
  const a=await validarOAuth({authorization:"Bearer abc"},cfg,async()=>({sub:"aluna-123",role:"authenticated",client_id:"chatgpt-test-client"}));
  assert.equal(a.sub,"aluna-123");
});

test("rejeita tokens comuns sem client_id",async()=>{
  const cfg=configuracaoOAuth(env);
  await assert.rejects(validarOAuth({authorization:"Bearer abc"},cfg,async()=>({sub:"aluna-123",role:"authenticated"})),/não autorizado/);
});
test("rejeita client_id não autorizado ainda que a aluna seja permitida",async()=>{
  const cfg=configuracaoOAuth(env);
  await assert.rejects(validarOAuth({authorization:"Bearer abc"},cfg,async()=>({sub:"aluna-123",role:"authenticated",client_id:"outro-app"})),/não autorizado/);
});
test("rejeita role diferente de authenticated",async()=>{
  const cfg=configuracaoOAuth(env);
  await assert.rejects(validarOAuth({authorization:"Bearer abc"},cfg,async()=>({sub:"aluna-123",role:"anon",client_id:"chatgpt-test-client"})),/não autorizado/);
});
