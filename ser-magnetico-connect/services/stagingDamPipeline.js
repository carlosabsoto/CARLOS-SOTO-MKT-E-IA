import { decidirAcesso } from "./accessGate.js";

/**
 * Camada de aplicação DAM. Agnóstica ao HTTP/MCP; deve ser chamada
 * somente após extração segura do token Bearer pelo servidor.
 * Todas as entradas externas passam pelos métodos de validação injetados.
 * Nenhuma chamada ao catálogo acontece antes da decisão "liberado".
 */
export async function executarDamAutorizado({
  bearerToken,
  rastreio,
  verificarJwt,
  obterVinculoConfiavel,
  consultarLicenca,
  consultarRastreio
}) {
  if (typeof consultarRastreio !== "function") {
    return { status:503, codigo:"SERVICO_INDISPONIVEL", mensagem:"Serviço DAM indisponível." };
  }
  const decisao=await decidirAcesso({
    bearerToken,
    produto:"dam-rapido",
    verificarJwt,
    obterVinculoConfiavel,
    consultarLicenca
  });
  if (!decisao.liberado) {
    return {status:decisao.status,codigo:decisao.codigo,mensagem:decisao.mensagem};
  }
  try {
    // consultarRastreio deve validar os códigos com o núcleo oficial DAM.
    const resultado=await consultarRastreio(rastreio);
    return {status:200,codigo:"RASTREIO_CONCLUIDO",mensagem:decisao.mensagem,resultado};
  } catch {
    // Não retornar dados parciais nem exceções internas ao usuário.
    return {status:502,codigo:"RASTREIO_INDISPONIVEL",mensagem:"Não foi possível consultar o DAM agora."};
  }
}
