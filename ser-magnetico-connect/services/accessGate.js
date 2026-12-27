import { RECURSOS, validarVinculoOAuth } from "./oauthBinding.js";
import { consultarPermissao } from "./entitlement.js";

/**
 * Porteiro do Ser Magnético Connect.
 * A autenticação JWT e a consulta de um vínculo confiável devem ser realizadas
 * pelas integrações reais: NÃO aceita dados de identidade enviados pela aluna.
 * Não abre conversas: retorna a decisão para o servidor MCP autorizar a sessão.
 */
export const NOMES = Object.freeze({
  "bio-humano":"Bio Humano",
  "dam-rapido":"DAM",
  "bio-pet":"Bio PET",
  "espiritos-miasmas":"Espíritos e Miasmas"
});

export async function decidirAcesso({
  bearerToken,
  produto,
  verificarJwt,
  obterVinculoConfiavel,
  consultarLicenca = consultarPermissao
}) {
  if (!Object.hasOwn(RECURSOS,produto)) {
    return { liberado:false, codigo:"PRODUTO_INVALIDO", status:403, mensagem:"Esta IA não está disponível." };
  }
  if (typeof bearerToken!=="string" || !bearerToken || typeof verificarJwt!=="function" ||
      typeof obterVinculoConfiavel!=="function") {
    return { liberado:false, codigo:"NAO_AUTENTICADO", status:401, mensagem:"Conecte sua conta para continuar." };
  }
  const recurso = RECURSOS[produto];
  let claims;
  try {
    // Implementação deve confirmar JWT real via JWKS, exp, iss, aud = recurso.
    claims=await verificarJwt(bearerToken,recurso);
    const registro=await obterVinculoConfiavel(claims.client_id,recurso);
    validarVinculoOAuth(claims,registro,recurso);
  } catch {
    return { liberado:false,codigo:"NAO_AUTORIZADO",status:403,mensagem:"Não foi possível autorizar sua conexão." };
  }
  let autorizado;
  try {
    // A RPC v2 consulta status e vigência. Revalidar em cada chamada, não cachear.
    autorizado=await consultarLicenca(bearerToken,produto,{rpc:"sm_tenho_acesso_v2"});
    if (typeof autorizado!=="boolean") throw new Error("Resultado inválido");
  } catch {
    return { liberado:false,codigo:"VERIFICACAO_INDISPONIVEL",status:503,mensagem:"Não foi possível verificar sua licença agora." };
  }
  if (!autorizado) {
    return { liberado:false,codigo:"SEM_LICENCA_VIGENTE",status:403,mensagem:`Seu acesso a ${NOMES[produto]} não está ativo. Consulte o suporte Ser Magnético.` };
  }
  return { liberado:true,codigo:"ACESSO_LIBERADO",status:200,mensagem:`Conectada ao Ser Magnético — ${NOMES[produto]}. Pode enviar seu rastreio.` };
}
