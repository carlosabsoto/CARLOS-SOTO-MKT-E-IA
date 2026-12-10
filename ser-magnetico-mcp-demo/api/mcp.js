/**
 * SERVIDOR DEMO ISOLADO, SEM ACESSO A INFORMAÇÕES REAIS.
 * É seguro publicar este projeto em separado para testar a interface do ChatGPT.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

function criarServidor() {
  const server = new McpServer({ name: "ser-bio-humano-demonstracao", version: "0.1.0" });
  server.registerTool("demonstrarRastreioBioHumano", {
    title: "Demonstração Bio Humano",
    description: "Exibe somente dados inteiramente fictícios para avaliar a interface do ChatGPT. Não consulta APIs reais. Não inserir dados pessoais.",
    inputSchema: {
      paresEmocionais: z.array(z.number().int().min(1).max(95)).max(10).default([]),
      reservatorios: z.array(z.number().int().min(1).max(37)).max(10).default([])
    }
  }, async ({ paresEmocionais, reservatorios }) => {
    const retorno = {
      demonstracao: true,
      success: true,
      curso: "bio-humano",
      dados_recebidos: {
        paresEmocionais: [...new Set(paresEmocionais)].sort((a,b) => a-b),
        reservatorios: [...new Set(reservatorios)].sort((a,b) => a-b)
      },
      resultado: [
        "DEMONSTRAÇÃO — SEM CONTEÚDO OFICIAL",
        "PARES EMOCIONAIS",
        "Exemplo fictício de apresentação do rastreio. Nenhuma interpretação terapêutica é realizada.",
        "RESERVATÓRIOS",
        "Exemplo fictício. O objetivo é apenas demonstrar a experiência de uma ferramenta MCP."
      ],
      aviso: "Este resultado é demonstrativo, não um diagnóstico ou resultado oficial."
    };
    return {
      content: [{type:"text",text:JSON.stringify(retorno)}],
      structuredContent: retorno
    };
  });
  return server;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow","POST");
    return res.status(405).end();
  }
  const server = criarServidor();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req,res,req.body);
  } catch (err) {
    console.error("Falha de transporte MCP de demonstração",err instanceof Error?err.name:"unknown");
    if (!res.headersSent) res.status(500).json({error:"Falha no MCP de demonstração."});
  } finally {
    await transport.close().catch(()=>{});
    await server.close().catch(()=>{});
  }
}
