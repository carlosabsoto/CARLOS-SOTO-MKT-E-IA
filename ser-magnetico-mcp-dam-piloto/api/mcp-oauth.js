import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {StreamableHTTPServerTransport} from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import {z} from "zod";
import {executarRastreioDAM} from "../services/damProvider.js";
import {configDiscovery,configOAuth,verifyOAuth,challengeOAuth} from "../services/oauthGate.js";
import {checkDAMAccess} from "../services/accessDAM.js";

export function createDAMServer(){
  const server=new McpServer({name:"ser-magnetico-dam-oauth",version:"0.1.0"});
  const list=(max,min=1)=>z.array(z.number().int().min(min).max(max)).max(100).default([]);
  server.registerTool("executarRastreioDAM",{
    title:"Consultar rastreio DAM do curso Ser Magnético",
    description:"Consulta exclusivamente os textos do curso DAM por Carta da Consciência/Campo, Áreas Sistêmicas, Áreas de Atuação, Desativações e Ativações. O resultado deve apresentar INTEGRALMENTE cada bloco retornado pela fonte oficial, sem resumir, alterar, completar ou inventar interpretações. A ordem é Cartas, Áreas Sistêmicas, Áreas de Atuação, Desativações, Ativações. São reflexões do material do curso e não diagnóstico, tratamento ou orientação clínica.",
    annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},
    inputSchema:{
      texto:z.string().max(4000).optional().describe("Rastreio DAM em texto livre; o backend oficial interpreta os campos."),
      cartas:list(33,0),
      areasSistemicas:list(4),
      areasDeAtuacao:list(13),
      desativacoes:list(63),
      ativacoes:list(32)
    }
  },async(args)=>{
    try{
      const result=await executarRastreioDAM(args);
      return {
        content:[{type:"text",text:result.success
          ? "DAM — TEXTOS DO MATERIAL DO CURSO, NA ÍNTEGRA. Não resuma ou omita os blocos:\n\n"+
            result.resultado.join("\n\n---\n\n")
          :JSON.stringify(result)}],
        structuredContent:result,
        isError:!result.success
      };
    }catch{
      return {content:[{type:"text",text:JSON.stringify({
        success:false,curso:"dam",resultado:[],erro:"Consulta DAM não disponível.",retry:false
      })}],isError:true};
    }
  });
  return server;
}
export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store");
  let discovery;
  try{discovery=configDiscovery();}catch{return res.status(503).json({error:"OAuth DAM não configurado."});}
  const challenge=challengeOAuth(discovery);
  if(!/^Bearer\s+\S+$/i.test(req.headers?.authorization||"")){
    res.setHeader("WWW-Authenticate",challenge);
    return res.status(401).json({error:"Autenticação OAuth necessária."});
  }
  let cfg;
  try{cfg=configOAuth();}catch{return res.status(503).json({error:"OAuth DAM não configurado."});}
  try{
    const verified=await verifyOAuth(req.headers,cfg);
    if(cfg.mode==="database" && !(await checkDAMAccess(verified.token)))
      return res.status(403).json({error:"Matrícula DAM não autorizada."});
  }catch(e){
    if(e.status===401){res.setHeader("WWW-Authenticate",challenge);
      return res.status(401).json({error:"Autenticação OAuth necessária."});}
    if(!e.status)return res.status(503).json({error:"Autorização DAM indisponível."});
    return res.status(403).json({error:"Acesso DAM não autorizado."});
  }
  if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).end();}
  const server=createDAMServer();
  const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
  try{await server.connect(transport);await transport.handleRequest(req,res,req.body);}
  catch{if(!res.headersSent)res.status(500).json({error:"Falha interna do servidor DAM."});}
  finally{await transport.close().catch(()=>{});await server.close().catch(()=>{});}
}
