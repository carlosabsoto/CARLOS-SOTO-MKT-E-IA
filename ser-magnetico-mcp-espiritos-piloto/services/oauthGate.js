import { createRemoteJWKSet, jwtVerify } from "jose";

const MCP_RESOURCE = "https://ser-magnetico-mcp-espiritos-piloto.vercel.app/mcp-oauth";
const METADATA_URL = "https://ser-magnetico-mcp-espiritos-piloto.vercel.app/.well-known/oauth-protected-resource/mcp-oauth";
const JWKS = new Map();

function urlSegura(value, name) {
  if (typeof value !== "string" || !value) throw new Error(`OAuth não configurado: ${name} ausente.`);
  const uri = new URL(value);
  if (uri.protocol !== "https:" || uri.username || uri.password || uri.hash || uri.search) {
    throw new Error(`OAuth inválido: ${name} deve ser HTTPS sem credenciais.`);
  }
  return uri.toString().replace(/\/$/, "");
}

export function configuracaoDescobertaOAuth(env = process.env) {
  const issuer = urlSegura(env.SER_MAGNETICO_OAUTH_ISSUER, "SER_MAGNETICO_OAUTH_ISSUER");
  const jwksUri = urlSegura(env.SER_MAGNETICO_OAUTH_JWKS_URL, "SER_MAGNETICO_OAUTH_JWKS_URL");
  return { issuer, jwksUri, resource: MCP_RESOURCE, metadataUrl: METADATA_URL };
}

export function configuracaoOAuth(env = process.env) {
  const base = configuracaoDescobertaOAuth(env);
  if (!env.SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS?.trim()) {
    throw new Error("OAuth não configurado: lista de clientes OAuth autorizados ausente.");
  }
  const mode = env.SER_MAGNETICO_ACCESS_MODE === "database" ? "database" : "static";
  if (mode === "static" && !env.SER_MAGNETICO_OAUTH_ALLOWED_SUBS?.trim()) {
    throw new Error("OAuth não configurado: lista de usuários autorizados ausente.");
  }
  const allowed = new Set((env.SER_MAGNETICO_OAUTH_ALLOWED_SUBS || "").split(",").map(x=>x.trim()).filter(Boolean));
  if (mode === "static" && !allowed.size) throw new Error("OAuth não configurado: sem usuários autorizados.");
  const allowedClients = new Set(env.SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS.split(",").map(x=>x.trim()).filter(Boolean));
  if (!allowedClients.size) throw new Error("OAuth não configurado: sem clientes OAuth autorizados.");
  // OAuth MCP exige token vinculado ao recurso. Supabase precisa de Access Token Hook
  // para emitir aud=MCP_RESOURCE para o client_id aprovado; aud=authenticated é recusado.
  // Tokens de login comuns e clientes externos são recusados.
  return { ...base, mode, allowed, allowedClients, audience: MCP_RESOURCE };
}

export function metadataRecurso(config) {
  return {
    resource: config.resource,
    authorization_servers: [config.issuer],
    bearer_methods_supported: ["header"],
    scopes_supported: ["openid"]
  };
}

function invalidToken(message="Credencial OAuth inválida.") {
  const e = new Error(message);
  e.status = 401;
  return e;
}

export async function validarOAuth(headers, config, verify = async (token, cfg) => {
  let jwks = JWKS.get(cfg.jwksUri);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(cfg.jwksUri), { timeoutDuration: 5000, cooldownDuration: 30000 });
    JWKS.set(cfg.jwksUri, jwks);
  }
  const { payload } = await jwtVerify(token, jwks, {
    issuer: cfg.issuer,
    audience: cfg.audience,
    algorithms: ["RS256", "ES256"],
    clockTolerance: 5
  });
  return payload;
}) {
  const auth = headers?.authorization ?? headers?.Authorization ?? "";
  const match = /^Bearer ([A-Za-z0-9._~+/-]+=*)$/i.exec(auth);
  if (!match) throw invalidToken("Token Bearer ausente.");
  let claims;
  try { claims = await verify(match[1], config); }
  catch { throw invalidToken(); }
  if (!claims || typeof claims !== "object" ||
      typeof claims.sub !== "string" || (config.mode !== "database" && !config.allowed.has(claims.sub)) ||
      claims.role !== "authenticated" ||
      typeof claims.client_id !== "string" || !config.allowedClients.has(claims.client_id)) {
    const e = new Error("Usuário não autorizado para o Espíritos e Miasmas.");
    e.status = 403;
    throw e;
  }
  // JWT validation enforces the exact MCP resource audience, issuer, algorithm and expiry.
  // The additional allowlists bind the OAuth token to an approved user AND client.
  return { sub: claims.sub };
}

export function oauthChallenge(config) {
  return `Bearer resource_metadata="${config.metadataUrl}", scope="openid"`;
}
