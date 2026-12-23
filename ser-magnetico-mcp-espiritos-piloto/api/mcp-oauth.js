import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { consultarEspiritos } from "../services/content.js";
import { configuracaoDescobertaOAuth, configuracaoOAuth, validarOAuth, oauthChallenge } from "../services/oauthGate.js";

export function criarServidor(){
 const server=new McpServer({name:"ser-magnetico-espiritos-miasmas",version:"0.1.0"});
 const codes=z.array(z.number().int().min(1).max(9999)).max(300).default([]);
 server.registerTool("executarRastreioEspiritosMiasmas",{
  title:"Ser Espíritos e Miasmas — rastreio oficial",
  description:"Consulte os textos oficiais das categorias portais, pactos, espíritos, energias densas, associações emocionais, miasmas e mantras. Retorne conteúdos integrais, não invente textos para códigos inexistentes. Material espiritual e reflexivo, sem afirmações médicas verificadas ou promessas terapêuticas.",
  annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},
  inputSchema:{portais:codes,pactos:codes,espiritos:codes,energias:codes,associacoes:codes,miasmas:codes,mantras:codes}
 },async args=>{
  try{const data=await consultarEspiritos(args);return {content:[{type:"text",text:"ESPÍRITOS E MIASMAS — CONTEÚDO ORIGINAL. Apresente todos os blocos sem inventar; material espiritual/reflexivo, não clínico.\n\n"+data.resultado.join("")}],structuredContent:data};}
  catch{return {content:[{type:"text",text:JSON.stringify({success:false,curso:"espiritos-miasmas",erro:"Não foi possível consultar o conteúdo Espíritos e Miasmas."})}],isError:true};}
 });
 return server;
}
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 let discovery;
 try{discovery=configuracaoDescobertaOAuth();}catch{return res.status(503).json({error:"OAuth não configurado."});}
 const challenge=oauthChallenge(discovery);
 const bearer=req.headers?.authorization??"";
 if(!/^Bearer\s+\S+$/i.test(bearer)){res.setHeader("WWW-Authenticate",challenge);return res.status(401).json({error:"Autenticação OAuth necessária."});}
 let config;
 try{config=configuracaoOAuth();}catch{return res.status(503).json({error:"OAuth não configurado."});}
 try{await validarOAuth(req.headers,config);}catch(e){if(e.status===401){res.setHeader("WWW-Authenticate",challenge);return res.status(401).json({error:"Autenticação OAuth necessária."});}return res.status(403).json({error:"Não autorizado."});}
 if(config.mode==="database")return res.status(503).json({error:"Modo database ainda não implementado para Espíritos e Miasmas."});
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).end();}
 const server=criarServidor(),transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
 try{await server.connect(transport);await transport.handleRequest(req,res,req.body);}
 catch{if(!res.headersSent)res.status(500).json({error:"Falha do servidor MCP."});}
 finally{await transport.close().catch(()=>{});await server.close().catch(()=>{});}
}
