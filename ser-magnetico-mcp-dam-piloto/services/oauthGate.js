import { createRemoteJWKSet,jwtVerify } from "jose";
const jwksCache=new Map();
function safeUrl(s,name){
  if(!s) throw new Error(`OAuth: ${name} ausente.`);
  const u=new URL(s);
  if(u.protocol!=="https:" || u.username || u.password || u.search || u.hash)
    throw new Error(`OAuth: ${name} inválido.`);
  return u.toString().replace(/\/$/,"");
}
export function configDiscovery(env=process.env){
  const resource=safeUrl(env.SER_MAGNETICO_DAM_RESOURCE_URL,"DAM_RESOURCE_URL");
  if(!resource.endsWith("/mcp-oauth"))throw new Error("OAuth: recurso DAM deve terminar em /mcp-oauth.");
  const issuer=safeUrl(env.SER_MAGNETICO_OAUTH_ISSUER,"OAUTH_ISSUER");
  const jwksUri=safeUrl(env.SER_MAGNETICO_OAUTH_JWKS_URL,"OAUTH_JWKS_URL");
  const metadataUrl=new URL("/.well-known/oauth-protected-resource/mcp-oauth",resource).toString();
  return {resource,issuer,jwksUri,metadataUrl};
}
export function configOAuth(env=process.env){
  const c=configDiscovery(env);
  const clients=new Set((env.SER_MAGNETICO_DAM_ALLOWED_CLIENT_IDS||"").split(",").map(x=>x.trim()).filter(Boolean));
  if(!clients.size)throw new Error("OAuth DAM: clientes permitidos ausentes.");
  const mode=env.SER_MAGNETICO_DAM_ACCESS_MODE==="database"?"database":"static";
  const users=new Set((env.SER_MAGNETICO_DAM_ALLOWED_SUBS||"").split(",").map(x=>x.trim()).filter(Boolean));
  if(mode==="static" && !users.size)throw new Error("OAuth DAM: usuários permitidos ausentes.");
  return {...c,clients,users,mode};
}
export function metadataOAuth(c){return{
  resource:c.resource,authorization_servers:[c.issuer],
  bearer_methods_supported:["header"],scopes_supported:["openid"]
};}
export function challengeOAuth(c){
  return `Bearer resource_metadata="${c.metadataUrl}", scope="openid"`;
}
export async function verifyOAuth(headers,c,verify=async(token)=>{
  let keys=jwksCache.get(c.jwksUri);
  if(!keys){keys=createRemoteJWKSet(new URL(c.jwksUri),{timeoutDuration:5000});jwksCache.set(c.jwksUri,keys);}
  const {payload}=await jwtVerify(token,keys,{issuer:c.issuer,audience:c.resource,
    algorithms:["ES256","RS256"],clockTolerance:5});
  return payload;
}){
  const m=/^Bearer ([A-Za-z0-9._~+/-]+=*)$/i.exec(headers?.authorization || "");
  if(!m){const e=new Error("Bearer ausente.");e.status=401;throw e;}
  let data;
  try{data=await verify(m[1],c);}catch{const e=new Error("JWT inválido.");e.status=401;throw e;}
  if(!data || data.role!=="authenticated" || typeof data.sub!=="string" ||
      typeof data.client_id!=="string" || !c.clients.has(data.client_id) ||
      (c.mode!=="database" && !c.users.has(data.sub))){
    const e=new Error("Acesso DAM não permitido.");e.status=403;throw e;
  }
  return {sub:data.sub,token:m[1]};
}
