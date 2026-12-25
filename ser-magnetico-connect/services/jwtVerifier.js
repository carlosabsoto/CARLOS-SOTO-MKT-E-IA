import { createRemoteJWKSet, jwtVerify } from "jose";
import { RECURSOS } from "./oauthBinding.js";

const cachedJwks = new Map();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SUPABASE_ISSUER = /^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1$/;
const SUPABASE_JWKS = /^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1\/\.well-known\/jwks\.json$/;

export class JwtInvalido extends Error {
  constructor() { super("Token de autenticação inválido."); this.name="JwtInvalido"; this.status=401; }
}

export function configurarVerificador(env=process.env) {
  const issuer=(env.SER_MAGNETICO_OAUTH_ISSUER||"").replace(/\/$/,"");
  const jwksUrl=env.SER_MAGNETICO_OAUTH_JWKS_URL||"";
  if(!SUPABASE_ISSUER.test(issuer) || !SUPABASE_JWKS.test(jwksUrl) ||
    jwksUrl!==issuer+"/.well-known/jwks.json") throw new Error("Configuração OAuth insegura.");
  return Object.freeze({issuer,jwksUrl});
}

/**
 * Verifica assinatura e claims do token OAuth antes de consultar as licenças.
 * A audiência não é escolhida pelo usuário: somente a URI fixa do produto.
 * O registro client_id -> recurso deverá vir de uma fonte de confiança adicional.
 */
export async function verificarTokenMcp(token, recurso, {
  env=process.env,
  verificar=jwtVerify,
  criarJwks=createRemoteJWKSet
}={}) {
  if(typeof token!=="string" || !/^[A-Za-z0-9._~+/-]+=*$/.test(token) ||
    !Object.values(RECURSOS).includes(recurso)) throw new JwtInvalido();
  let config;
  try { config=configurarVerificador(env); } catch { throw new JwtInvalido(); }
  let jwks=cachedJwks.get(config.jwksUrl);
  if(!jwks){
    jwks=criarJwks(new URL(config.jwksUrl),{timeoutDuration:5000,cooldownDuration:30000});
    cachedJwks.set(config.jwksUrl,jwks);
  }
  let payload;
  try {
    ({payload}=await verificar(token,jwks,{
      issuer:config.issuer,audience:recurso,algorithms:["RS256","ES256"],clockTolerance:5,
      requiredClaims:["sub","exp","iat","iss","aud"]
    }));
  } catch { throw new JwtInvalido(); }
  if(!payload || !UUID.test(payload.sub??"") || !UUID.test(payload.client_id??"") ||
    payload.role!=="authenticated" || payload.is_anonymous===true ||
    payload.aud!==recurso || payload.iss!==config.issuer) throw new JwtInvalido();
  return Object.freeze({
    sub:payload.sub,
    client_id:payload.client_id,
    aud:payload.aud,
    role:payload.role
  });
}
