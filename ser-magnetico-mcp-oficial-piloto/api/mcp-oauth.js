/**
 * Endpoint OAuth dedicado. O MCP legado /mcp continua protegido por Bearer
 * estático durante o piloto, sem mudanças no seu comportamento.
 *
 * REQUISITOS PARA ATIVAR:
 * - OAuth 2.1 Authorization Server com PKCE S256 e DCR ou CIMD
 * - JWT assinado pelo Supabase, aud=MCP_RESOURCE, client_id permitido
 * - SER_MAGNETICO_OAUTH_ISSUER, SER_MAGNETICO_OAUTH_JWKS_URL e
 *   SER_MAGNETICO_OAUTH_ALLOWED_SUBS e SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS no ambiente Vercel.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { executarRastreioBioHumano } from "../services/mcpBioHumano.js";
import { configuracaoDescobertaOAuth, configuracaoOAuth, validarOAuth, oauthChallenge } from "../services/oauthGate.js";

function criarServidor() {
  const server = new McpServer({ name: "ser-bio-humano-oficial-oauth", version: "0.2.0" });
  const lista = (max)=>z.array(z.number().int().min(1).max(max)).max(300).default([]);
  server.registerTool("executarRastreioBioHumano", {
    title: "Rastreio oficial Bio Humano",
    description: "Retorna textos do curso Bio Humano exclusivamente pela API oficial. Não constitui diagnóstico médico.",
    inputSchema: {
      paresEmocionais: lista(95),
      reservatorios: lista(37),
      rastreioGeral: lista(286),
      sistemas: lista(31),
      paresSistema: z.array(z.object({
        sistema: z.number().int().min(1).max(31),
        par: z.number().int().min(1).max(9999)
      }).strict()).max(300).default([]),
      protocolos: lista(19)
    }
  }, async (args)=>{
    try {
      const data=await executarRastreioBioHumano(args);
      return { content:[{type:"text",text:JSON.stringify(data)}],isError:!data.success };
    } catch {
      return { content:[{type:"text",text:JSON.stringify({
        success:false,curso:"bio-humano",resultado:[],erro:"Falha ao consultar a API oficial.",retry:false
      })}],isError:true };
    }
  });
  return server;
}

export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store");
  // A descoberta pública deve poder iniciar o OAuth antes do registro do client_id.
  // Nenhuma ferramenta fica disponível sem a configuração completa e JWT válido.
  let discovery;
  try { discovery = configuracaoDescobertaOAuth(); } catch {
    return res.status(503).json({error:"OAuth ainda não configurado."});
  }
  const challenge = oauthChallenge(discovery);
  const bearer = req.headers?.authorization ?? "";
  if (!/^Bearer\s+\S+$/i.test(bearer)) {
    res.setHeader("WWW-Authenticate", challenge);
    return res.status(401).json({error:"Autenticação OAuth necessária."});
  }
  let cfg;
  try { cfg = configuracaoOAuth(); } catch {
    return res.status(503).json({error:"OAuth ainda não configurado."});
  }
  try { await validarOAuth(req.headers, cfg); }
  catch(e) {
    if (e.status === 401) {
      res.setHeader("WWW-Authenticate", challenge);
      return res.status(401).json({error:"Autenticação OAuth necessária."});
    }
    return res.status(403).json({error:"Acesso não autorizado."});
  }
  if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).end();}
  const server=criarServidor();
  const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
  try {await server.connect(transport);await transport.handleRequest(req,res,req.body);}
  catch {
    if(!res.headersSent)res.status(500).json({error:"Falha no MCP OAuth."});
  } finally {
    await transport.close().catch(()=>{});
    await server.close().catch(()=>{});
  }
}
