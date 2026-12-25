import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {StreamableHTTPServerTransport} from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import {z} from "zod";
import {autorizarDam} from "../services/stagingAccess.js";
import {consultarDAM} from "../services/damCatalog.js";
const metadata="https://ser-magnetico-connect-teste.vercel.app/.well-known/oauth-protected-resource/mcp-oauth";
function criarServidor(){
 const server=new McpServer({name:"ser-magnetico-connect-hml-dam",version:"0.2.0"});
 const codes=z.array(z.number().int().min(1).max(9999)).max(300).default([]);
 server.registerTool("executarRastreioDAM",{
  title:"Rastreio DAM — Ser Magnético (Homologação)",
  description:"Devolva integralmente os textos originais de cartas, áreas, desativações e ativações. Material educacional e reflexivo, não diagnóstico médico.",
  annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},
  inputSchema:{cartas:codes,areasSistemicas:codes,areasDeAtuacao:codes,desativacoes:codes,ativacoes:codes}
 },async args=>{
  try{const data=await consultarDAM(args);
   return {content:[{type:"text",text:"DAM — CONTEÚDO ORIGINAL DO CURSO. Apresente integralmente todos os blocos e perguntas; não resuma. Material educacional.\n\n"+data.resultado.join("")}],structuredContent:data};
  }catch{return {isError:true,content:[{type:"text",text:"Não foi possível consultar o DAM."}]};}
 });
 return server;
}
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 const auth=req.headers?.authorization??"";
 const match=/^Bearer\s+([A-Za-z0-9._~+/-]+=*)$/i.exec(auth);
 if(!match){
  res.setHeader("WWW-Authenticate",`Bearer resource_metadata="${metadata}", scope="openid"`);
  return res.status(401).json({error:"oauth_required"});
 }
 const decision=await autorizarDam({token:match[1]});
 if(decision.status!==200)return res.status(decision.status).json({error:decision.error});
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).end();}
 const server=criarServidor();
 const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
 try{await server.connect(transport);await transport.handleRequest(req,res,req.body);}
 catch {if(!res.headersSent)return res.status(500).json({error:"mcp_transport_failed"});}
 finally {await transport.close().catch(()=>{});await server.close().catch(()=>{});}
}
