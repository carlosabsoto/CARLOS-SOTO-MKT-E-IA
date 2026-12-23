import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { consultarBioPet } from "../services/content.js";
import { configuracaoDescobertaOAuth, configuracaoOAuth, validarOAuth, oauthChallenge } from "../services/oauthGate.js";

export function criarServidor(){
 const server=new McpServer({name:"ser-magnetico-bio-pet",version:"0.1.0"});
 const codes=z.array(z.number().int().min(1).max(9999)).max(300).default([]);
 server.registerTool("executarRastreioBioPET",{
  title:"Ser Bio PET — rastreio oficial",
  description:"Consulte o catálogo original Bio Animal/PET. Retorne integralmente pares emocionais, reservatórios, rastreio geral, sistemas e pares por sistema. Preserve os textos, não invente códigos ou descrições. Conteúdo educacional/reflexivo, não diagnóstico ou tratamento veterinário.",
  annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},
  inputSchema:{paresEmocionais:codes,reservatorios:codes,rastreioGeral:codes,sistemas:codes,paresSistema:z.array(z.object({sistema:z.number().int().min(1).max(9999),par:z.number().int().min(1).max(9999)}).strict()).max(300).default([])}
 },async args=>{
  try{const data=await consultarBioPet(args);return {content:[{type:"text",text:"BIO PET — CONTEÚDO ORIGINAL. Apresente integralmente sem inventar; informações educacionais, não diagnósticos veterinários.\n\n"+data.resultado.join("")}],structuredContent:data};}
  catch{return {content:[{type:"text",text:JSON.stringify({success:false,curso:"bio-animal",erro:"Não foi possível consultar o conteúdo Bio PET."})}],isError:true};}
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
 if(config.mode==="database")return res.status(503).json({error:"Modo database ainda não implementado para Bio PET."});
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).end();}
 const server=criarServidor(),transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
 try{await server.connect(transport);await transport.handleRequest(req,res,req.body);}
 catch{if(!res.headersSent)res.status(500).json({error:"Falha do servidor MCP."});}
 finally{await transport.close().catch(()=>{});await server.close().catch(()=>{});}
}
