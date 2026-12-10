/**
 * MCP de demonstração isolado — sem acesso ao GitHub, agregador, banco,
 * API de produção ou informações de usuários.
 *
 * ATENÇÃO: este endpoint é propositalmente público para demonstrações.
 * Não apresentar sua saída como rastreio oficial.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const BLOCOS_DEMO = Object.freeze([
  "DEMONSTRAÇÃO — DADOS FICTÍCIOS. NÃO É UM RASTREIO OFICIAL.",
  "PARES EMOCIONAIS — EXEMPLO ILUSTRATIVO",
  "O código informado foi recebido para demonstração da interface. Nenhuma interpretação de saúde foi realizada.",
  "RESERVATÓRIOS — EXEMPLO ILUSTRATIVO",
  "A consulta demonstrativa mostra apenas o fluxo técnico de uma ferramenta MCP."
]);

export function criarServidorDemo() {
  const server = new McpServer({ name: "ser-magnetico-bio-humano-demo", version: "0.1.0" });
  server.registerTool("demonstrarRastreioBioHumano", {
    title: "Demonstrar rastreio Bio Humano (fictício)",
    description: "DEMONSTRAÇÃO com dados fictícios, sem consulta real e sem diagnóstico. Para validar o uso da ferramenta pelo ChatGPT. Não enviar dados pessoais.",
    inputSchema: {
      paresEmocionais: z.array(z.number().int().min(1).max(95)).max(10).default([]),
      reservatorios: z.array(z.number().int().min(1).max(37)).max(10).default([])
    }
  }, async ({ paresEmocionais, reservatorios }) => {
    const resultado = {
      demonstracao: true,
      success: true,
      curso: "bio-humano",
      entradas_recebidas: {
        paresEmocionais: [...new Set(paresEmocionais)].sort((a,b) => a-b),
        reservatorios: [...new Set(reservatorios)].sort((a,b) => a-b)
      },
      resultado: BLOCOS_DEMO,
      aviso: "Conteúdo totalmente fictício. Este servidor não consulta a base oficial nem realiza avaliações de saúde."
    };
    return {
      content: [{ type: "text", text: JSON.stringify(resultado) }],
      structuredContent: resultado
    };
  });
  return server;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }
  const server = criarServidorDemo();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error("Erro MCP demo:", err instanceof Error ? err.name : "unknown");
    if (!res.headersSent) res.status(500).json({ error: "Erro na conexão MCP demo." });
  } finally {
    await transport.close().catch(() => {});
    await server.close().catch(() => {});
  }
}
