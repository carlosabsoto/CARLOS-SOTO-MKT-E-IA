/**
 * Guarda de isolamento OAuth para o Ser Magnético Connect.
 * Verificar primeiro JWT (assinatura, iss, aud, exp); em seguida vínculo
 * client_id -> resource URI aprovado em fonte confiável.
 * NÃO cria vínculos a partir de client_id, redirect_uri ou payload do usuário.
 */
export const RECURSOS = Object.freeze({
  "bio-humano": "https://ser-magnetico-mcp-oficial-piloto.vercel.app/mcp-oauth",
  "dam-rapido": "https://ser-magnetico-mcp-dam-piloto.vercel.app/mcp-oauth",
  "bio-pet": "https://ser-magnetico-mcp-bio-pet-piloto.vercel.app/mcp-oauth",
  "espiritos-miasmas": "https://ser-magnetico-mcp-espiritos-piloto.vercel.app/mcp-oauth"
});

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class AcessoNegado extends Error {
  constructor(message="Acesso OAuth não autorizado.") {
    super(message);
    this.name="AcessoNegado";
    this.status=403;
  }
}

export function validarVinculoOAuth(claims, registro, recursoEsperado) {
  if (!Object.values(RECURSOS).includes(recursoEsperado)) throw new AcessoNegado("Recurso desconhecido.");
  if (!claims || typeof claims!=="object" || claims.role!=="authenticated" ||
      typeof claims.sub!=="string" || !ID.test(claims.sub) ||
      typeof claims.client_id!=="string" || !ID.test(claims.client_id) ||
      claims.aud!==recursoEsperado) {
    throw new AcessoNegado();
  }
  if (!registro || registro.client_id!==claims.client_id ||
      registro.recurso!==recursoEsperado ||
      registro.status!=="ativo" ||
      registro.aprovado_por_origem_confiavel!==true) {
    throw new AcessoNegado();
  }
  // Não inferir audiência a partir de qualquer parâmetro enviado pelo cliente.
  // JWT deve ter sido verificado contra recursoEsperado ANTES desta função.
  return Object.freeze({userId:claims.sub,clientId:claims.client_id,recurso:recursoEsperado});
}
