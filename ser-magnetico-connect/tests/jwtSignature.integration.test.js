import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair, exportJWK, SignJWT, createLocalJWKSet } from "jose";
import { verificarTokenMcp } from "../services/jwtVerifier.js";
import { RECURSOS } from "../services/oauthBinding.js";

const issuer="https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1";
const env={
  SER_MAGNETICO_OAUTH_ISSUER:issuer,
  SER_MAGNETICO_OAUTH_JWKS_URL:issuer+"/.well-known/jwks.json"
};
const dam=RECURSOS["dam-rapido"];
const pet=RECURSOS["bio-pet"];
const subject="4f34e655-428a-474c-9f94-171b18ab6217";
const client="b0de127c-f855-4816-94e0-99cb961aa465";

async function fixture() {
  const {publicKey,privateKey}=await generateKeyPair("RS256");
  const jwk=await exportJWK(publicKey);
  jwk.kid="hml-rs256";
  jwk.alg="RS256";
  jwk.use="sig";
  const keys=createLocalJWKSet({keys:[jwk]});
  const criarJwks=()=>keys;
  async function assinar({aud=dam,role="authenticated",sub=subject,client_id=client,expires="10m"}={}) {
    return new SignJWT({role,client_id})
      .setProtectedHeader({alg:"RS256",kid:"hml-rs256"})
      .setIssuer(issuer).setAudience(aud).setSubject(sub)
      .setIssuedAt().setExpirationTime(expires).sign(privateKey);
  }
  return {assinar,criarJwks};
}
const sharedFixture=fixture();
test("assinatura RS256 verdadeira, JWKS local e aud DAM são aceitos",async()=>{
  const x=await sharedFixture;
  const token=await x.assinar();
  const claims=await verificarTokenMcp(token,dam,{env,criarJwks:x.criarJwks});
  assert.equal(claims.sub,subject);
  assert.equal(claims.client_id,client);
});
test("JWT válido de DAM não autentica no Bio PET",async()=>{
  const x=await sharedFixture;
  await assert.rejects(verificarTokenMcp(await x.assinar(),pet,{env,criarJwks:x.criarJwks}));
});
test("JWT com aud genérica authenticated é recusado",async()=>{
  const x=await sharedFixture;
  await assert.rejects(verificarTokenMcp(await x.assinar({aud:"authenticated"}),dam,{env,criarJwks:x.criarJwks}));
});
test("JWT expirado é recusado mesmo com assinatura válida",async()=>{
  const x=await sharedFixture;
  await assert.rejects(verificarTokenMcp(await x.assinar({expires:"-1h"}),dam,{env,criarJwks:x.criarJwks}));
});
test("JWT com papel anon é recusado apesar de assinatura válida",async()=>{
  const x=await sharedFixture;
  await assert.rejects(verificarTokenMcp(await x.assinar({role:"anon"}),dam,{env,criarJwks:x.criarJwks}));
});
test("JWT assinado por outra chave é recusado",async()=>{
  const verdadeiro=await sharedFixture;
  const atacante=await fixture();
  await assert.rejects(verificarTokenMcp(await atacante.assinar(),dam,{env,criarJwks:verdadeiro.criarJwks}));
});
