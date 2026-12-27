import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { consultarRastreioDam, formatarBlocosDam } from "../services/mcpDam.js";
import { configuracaoDescobertaOAuth, configuracaoOAuth, validarOAuth, oauthChallenge } from "../services/oauthGate.js";
import { consultarDireitoDam } from "../services/entitlementDam.js";

export function criarServidorDam() {
  const server = new McpServer({ name:"ser-magnetico-dam", version:"0.1.0" });
  const codes = z.array(z.number().int().min(1).max(9999)).max(300).default([]);
  server.registerTool("executarRastreioDAM", {
    title: "Rastreio DAM — material do curso Ser Magnético",
    description: "Consulte os códigos do curso DAM e devolva integralmente os textos originais de cada carta, área sistêmica, área de atuação, desativação e ativação, incluindo todas as perguntas. Para códigos que não existam no catálogo, informe explicitamente que não existem nos materiais do curso, sem inventar conteúdo. Não omita trechos nem invente significados. O material é reflexivo e educacional, não representa diagnóstico, tratamento nem promessa terapêutica.",
    annotations: { readOnlyHint:true, destructiveHint:false, openWorldHint:false },
    inputSchema: {
      cartas: codes, areasSistemicas: codes, areasDeAtuacao: codes,
      desativacoes: codes, ativacoes: codes
    }
  }, async (args)=>{
    try {
      const data = await consultarRastreioDam(args);
      return {
        content: [{ type:"text", text:"DAM — CONSULTA AO MATERIAL DO CURSO. Apresente integralmente os conteúdos encontrados e indique códigos inexistentes como ausentes do catálogo. Material educacional, não diagnóstico médico.\n\n"+formatarBlocosDam(data.resultado) }],
        structuredContent: data
      };
    } catch {
      return {content:[{type:"text",text:JSON.stringify({success:false,curso:"dam",erro:"Não foi possível consultar o conteúdo DAM."})}],isError:true};
    }
  });
  return server;
}

export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  let discovery;
  try {discovery = configuracaoDescobertaOAuth();} catch {
    return res.status(503).json({error:"OAuth ainda não configurado."});
  }
  const challenge=oauthChallenge(discovery);
  const bearer=req.headers?.authorization ?? "";
  if(!/^Bearer\s+\S+$/i.test(bearer)){
    res.setHeader("WWW-Authenticate",challenge);
    return res.status(401).json({error:"Autenticação OAuth necessária."});
  }
  let config;
  try {config=configuracaoOAuth();}catch {
    return res.status(503).json({error:"OAuth ainda não configurado."});
  }
  try {
    await validarOAuth(req.headers,config);
    if(config.mode==="database") {
      const token=bearer.replace(/^Bearer\s+/i,"");
      if(!await consultarDireitoDam(token)) return res.status(403).json({error:"Matrícula DAM sem acesso ativo."});
    }
  } catch(e) {
    if(e.status===401){
      res.setHeader("WWW-Authenticate",challenge);
      return res.status(401).json({error:"Autenticação OAuth necessária."});
    }
    if(config.mode==="database"&&!e.status) return res.status(503).json({error:"Não foi possível validar matrícula DAM."});
    return res.status(403).json({error:"Não autorizado."});
  }
  if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).end();}
  const server=criarServidorDam();
  const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
  try {
    await server.connect(transport);
    await transport.handleRequest(req,res,req.body);
  } catch {
    if(!res.headersSent)res.status(500).json({error:"Falha do servidor MCP."});
  } finally {
    await transport.close().catch(()=>{});
    await server.close().catch(()=>{});
  }
}
