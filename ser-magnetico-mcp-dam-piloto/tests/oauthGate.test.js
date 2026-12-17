import test from "node:test";
import assert from "node:assert/strict";
import {configDiscovery,configOAuth,metadataOAuth,verifyOAuth} from "../services/oauthGate.js";
const env={
  SER_MAGNETICO_DAM_RESOURCE_URL:"https://ser-magnetico-mcp-dam-piloto.vercel.app/mcp-oauth",
  SER_MAGNETICO_OAUTH_ISSUER:"https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1",
  SER_MAGNETICO_OAUTH_JWKS_URL:"https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1/.well-known/jwks.json",
  SER_MAGNETICO_DAM_ALLOWED_CLIENT_IDS:"dam-client",
  SER_MAGNETICO_DAM_ALLOWED_SUBS:"aluna-test"
};
test("recurso e descoberta exigem OAuth HTTPS separado",()=>{
  const r=configDiscovery(env);
  assert.equal(r.resource,env.SER_MAGNETICO_DAM_RESOURCE_URL);
  assert.equal(metadataOAuth(r).authorization_servers[0],env.SER_MAGNETICO_OAUTH_ISSUER);
});
test("falha fechado sem client permitido",()=>{
  assert.throws(()=>configOAuth({...env,SER_MAGNETICO_DAM_ALLOWED_CLIENT_IDS:""}),/clientes/);
});
test("recusa usuário não autorizado ou aplicativo errado",async()=>{
  const c=configOAuth(env);
  await assert.rejects(verifyOAuth({authorization:"Bearer token"},c,
    async()=>({sub:"intruso",role:"authenticated",client_id:"dam-client"})),/não permitido/);
  await assert.rejects(verifyOAuth({authorization:"Bearer token"},c,
    async()=>({sub:"aluna-test",role:"authenticated",client_id:"wrong"})),/não permitido/);
});
test("modo database exige apenas cliente e valida matrícula separadamente",async()=>{
  const c=configOAuth({...env,SER_MAGNETICO_DAM_ACCESS_MODE:"database",SER_MAGNETICO_DAM_ALLOWED_SUBS:""});
  const x=await verifyOAuth({authorization:"Bearer token"},c,
    async()=>({sub:"outra-aluna",role:"authenticated",client_id:"dam-client"}));
  assert.equal(x.sub,"outra-aluna");
});
