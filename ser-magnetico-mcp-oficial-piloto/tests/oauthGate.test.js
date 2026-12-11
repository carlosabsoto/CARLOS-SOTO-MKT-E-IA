import test from "node:test";
import assert from "node:assert/strict";
import { configuracaoOAuth, metadataRecurso, validarOAuth, oauthChallenge } from "../services/oauthGate.js";

const env = {
  SER_MAGNETICO_OAUTH_ISSUER: "https://auth.example.com/oauth",
  SER_MAGNETICO_OAUTH_JWKS_URL: "https://auth.example.com/.well-known/jwks.json",
  SER_MAGNETICO_OAUTH_ALLOWED_SUBS: "aluna-123, aluna-456"
};

test("fail closed quando issuer, JWKS ou allowlist não estão configurados",()=>{
  assert.throws(()=>configuracaoOAuth({}),/ausente/);
  assert.throws(()=>configuracaoOAuth({...env,SER_MAGNETICO_OAUTH_ALLOWED_SUBS:""}),/ausente/);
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
  await assert.rejects(validarOAuth({authorization:"Bearer abc"},cfg,async()=>({sub:"intruso"})),/não autorizado/);
});
test("permite apenas usuário explicitamente autorizado após verificação",async()=>{
  const cfg=configuracaoOAuth(env);
  const a=await validarOAuth({authorization:"Bearer abc"},cfg,async()=>({sub:"aluna-123"}));
  assert.equal(a.sub,"aluna-123");
});
