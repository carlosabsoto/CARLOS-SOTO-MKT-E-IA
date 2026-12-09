import { timingSafeEqual } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { executarRastreioBioHumano } from "../services/mcpBioHumano.js";

export function autorizado(headers = {}, secret = process.env.SER_MAGNETICO_MCP_TOKEN) {
  if (!secret || secret.length < 24) return false;
  const header = headers.authorization || headers.Authorization || "";
  const match = /^Bearer (.+)$/i.exec(header);
  if (!match) return false;
  const recebido = Buffer.from(match[1], "utf8");
  const esperado = Buffer.from(secret, "utf8");
  return recebido.length === esperado.length && timingSafeEqual(recebido, esperado);
}

export function criarServidorBioHumano() {
  const server = new McpServer({ name: "ser-magnetico-bio-humano", version: "0.1.0" });
  const lista = (max) => z.array(z.number().int().min(1).max(max)).max(300).default([]);

  server.registerTool("executarRastreioBioHumano", {
    title: "Consultar rastreio Bio Humano",
    description: "Consulta APENAS a API oficial do Bio Humano e retorna todos os blocos técnicos sem alteração. Não gera diagnósticos nem interpreta o conteúdo.",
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
  }, async (args) => {
    try {
      const resposta = await executarRastreioBioHumano(args);
      return {
        content: [{
          type: "text",
          text: JSON.stringify(resposta)
        }],
        isError: !resposta.success
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: JSON.stringify({
          success: false,
          curso: "bio-humano",
          resultado: [],
          erro: error instanceof Error ? error.message : "Falha no rastreio.",
          retry: false
        }) }],
        isError: true
      };
    }
  });
  return server;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.SER_MAGNETICO_MCP_TOKEN || process.env.SER_MAGNETICO_MCP_TOKEN.length < 24) {
    return res.status(503).json({ error: "MCP não configurado: credencial ausente." });
  }
  if (!autorizado(req.headers)) {
    res.setHeader("WWW-Authenticate", 'Bearer realm="Ser Magnetico MCP"');
    return res.status(401).json({ error: "Não autorizado." });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }

  const server = criarServidorBioHumano();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("Erro de transporte MCP:", error);
    if (!res.headersSent) res.status(500).json({ error: "Falha interna do MCP." });
  } finally {
    await transport.close().catch(() => {});
    await server.close().catch(() => {});
  }
}
