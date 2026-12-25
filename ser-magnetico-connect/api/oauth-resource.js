/**
 * Descoberta OAuth para o recurso MCP de homologação.
 * A identidade do recurso é fixa no servidor. Metadados sozinhos não
 * ativam autorização; não há rota DCR funcional neste checkpoint.
 */
const RESOURCE="https://ser-magnetico-connect-teste.vercel.app/mcp-oauth";
const ISSUER=/^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1$/;
export function metadadosOAuth(env=process.env) {
 const issuer=(env.SER_MAGNETICO_OAUTH_ISSUER||"").replace(/\/$/,"");
 if(!ISSUER.test(issuer)) throw new Error("OAuth não configurado");
 return {
  resource:RESOURCE,
  authorization_servers:[issuer],
  bearer_methods_supported:["header"],
  scopes_supported:["openid"]
 };
}
export default function handler(req,res) {
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET")return res.status(405).json({error:"method_not_allowed"});
 try {return res.status(200).json(metadadosOAuth());}
 catch{return res.status(503).json({error:"oauth_not_configured"});}
}
