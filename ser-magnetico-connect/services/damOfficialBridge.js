import { consultarRastreioDam, formatarBlocosDam } from "../../ser-magnetico-mcp-dam-piloto/services/mcpDam.js";
import { executarDamAutorizado } from "./stagingDamPipeline.js";

/**
 * Ponte de homologação com o núcleo DAM que já existe no repositório.
 * NÃO é uma rota HTTP/MCP, nem um authorization server.
 * A decisão de acesso é obrigatória ANTES da consulta ao catálogo.
 */
export async function consultarDamComLicenca({
  bearerToken,
  rastreio,
  verificarJwt,
  obterVinculoConfiavel,
  consultarLicenca,
  fetchConteudo = fetch
}) {
  return executarDamAutorizado({
    bearerToken,
    rastreio,
    verificarJwt,
    obterVinculoConfiavel,
    consultarLicenca,
    consultarRastreio:async entrada=>{
      const dados=await consultarRastreioDam(entrada,{fetchImpl:fetchConteudo});
      return {curso:"dam",conteudo:formatarBlocosDam(dados.resultado)};
    }
  });
}
