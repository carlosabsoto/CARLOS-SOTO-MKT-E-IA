/**
 * Registro OAuth de homologação. Esta camada NÃO É um servidor OAuth completo.
 * Um authorization server efetivo deve expor DCR/discovery, preservar PKCE,
 * authorization code, resource e refresh. Este orquestrador apenas assegura
 * que o client_id registrado para um recurso fixo seja persistido e auditável.
 */
import { RECURSOS } from "./oauthBinding.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class RegistroNaoAutorizado extends Error {
  constructor(message="Registro OAuth não autorizado.") {super(message);this.name="RegistroNaoAutorizado";this.status=403;}
}

function validarRedirectUri(value) {
  if (typeof value!=="string" || value.length>512) throw new RegistroNaoAutorizado();
  let u;
  try {u=new URL(value);}catch {throw new RegistroNaoAutorizado();}
  // Apenas callbacks oficiais do ChatGPT (estável ou específico); outros clientes exigem
  // uma política de trust equivalente e testes próprios.
  if (u.protocol!=="https:" || u.hostname!=="chatgpt.com" ||
      u.port || u.username || u.password || u.search || u.hash ||
      !(u.pathname==="/connector_platform_oauth_redirect" ||
        /^\/connector\/oauth\/[A-Za-z0-9_-]{8,128}$/.test(u.pathname))) throw new RegistroNaoAutorizado();
  return u.href;
}

export function validarSolicitacaoDcr(entrada) {
  if (!entrada || typeof entrada!=="object" || Array.isArray(entrada) ||
    !Array.isArray(entrada.redirect_uris) || entrada.redirect_uris.length!==1 ||
    entrada.token_endpoint_auth_method!=="none" ||
    (entrada.grant_types && (entrada.grant_types.length!==1 || entrada.grant_types[0]!=="authorization_code")) ||
    (entrada.response_types && (entrada.response_types.length!==1 || entrada.response_types[0]!=="code")) ||
    (entrada.scope && !/^(openid|openid profile|openid email|openid profile email|openid email profile)$/.test(entrada.scope)) ||
    Object.hasOwn(entrada,"client_id") || Object.hasOwn(entrada,"resource") ||
    Object.hasOwn(entrada,"client_secret") ) throw new RegistroNaoAutorizado();
  return {
    redirect_uris:[validarRedirectUri(entrada.redirect_uris[0])],
    token_endpoint_auth_method:"none",
    grant_types:["authorization_code"],
    response_types:["code"],
    scope:"openid",
    client_name:"ChatGPT — Ser Magnético"
  };
}

/**
 * resource vem da CONFIGURAÇÃO DO SERVIDOR (nunca do POST do cliente).
 * criarCliente deve executar DCR no authorization server.
 * gravarVinculo deve autenticar a escrita e garantir exclusividade no banco.
 * cancelarCliente deve revogar o cliente se a persistência falhar.
 * Sem esse adapter real, não existe caminho de sucesso.
 */
export async function registrarClienteDaIa({
  produto,solicitacao,criarCliente,gravarVinculo,cancelarCliente
}) {
  if (!Object.hasOwn(RECURSOS,produto) || typeof criarCliente!=="function" ||
    typeof gravarVinculo!=="function" || typeof cancelarCliente!=="function") throw new RegistroNaoAutorizado();
  const pedido=validarSolicitacaoDcr(solicitacao);
  const resource=RECURSOS[produto];
  const criado=await criarCliente(pedido);
  if (!criado || typeof criado.client_id!=="string" || !UUID.test(criado.client_id) ||
    !Array.isArray(criado.redirect_uris) ||
    criado.redirect_uris.length!==1 || criado.redirect_uris[0]!==pedido.redirect_uris[0]) {
    // Não é seguro aceitar um retorno ambíguo de DCR.
    if (criado?.client_id && UUID.test(criado.client_id)) {
      try {await cancelarCliente(criado.client_id);}catch { /* registrar em auditoria externa */ }
    }
    throw new RegistroNaoAutorizado("Resposta inválida do authorization server.");
  }
  try {
    const salvo=await gravarVinculo({
      client_id:criado.client_id,
      recurso:resource,
      status:"ativo",
      produto,
      origem:"dcr_chatgpt_gateway"
    });
    if (salvo!==true) throw new Error("Persistência não confirmada.");
  } catch {
    // Falha fechada: se revogação também falhar, o hook deve rejeitar este
    // client_id porque não haverá vínculo aprovado.
    try {await cancelarCliente(criado.client_id);}catch { /* monitorar reconciliação */ }
    throw new RegistroNaoAutorizado("Não foi possível concluir o vínculo de autorização.");
  }
  return criado;
}
