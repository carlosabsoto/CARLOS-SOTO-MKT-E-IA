/**
 * Uma aplicação OAuth pública por Connect, ilimitados usuários por client_id.
 * A matrícula é SEMPRE por sub do usuário, não por client_id.
 * Não alterar o hook dos quatro MCPs em operação.
 */
export const CONNECT_RESOURCE="https://ser-magnetico-connect-teste.vercel.app/mcp-oauth";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function configurarClienteConnect(env=process.env){
 const id=env.SER_MAGNETICO_HML_CLIENT_ID || env.SER_MAGNETICO_HML_STATIC_CLIENT_ID;
 if(typeof id!=="string"||!UUID.test(id))throw new Error("connect_client_not_configured");
 // Uma única credencial pública, reaproveitada entre alunas.
 return Object.freeze({clientId:id,resource:CONNECT_RESOURCE});
}
export function validarClienteConnect(claims,env=process.env){
 const {clientId,resource}=configurarClienteConnect(env);
 if(!claims||typeof claims!=="object"||
 !UUID.test(claims.sub??"")||claims.client_id!==clientId||
 claims.aud!==resource||claims.role!=="authenticated"||
 claims.is_anonymous===true)
 throw new Error("connect_client_not_authorized");
 return Object.freeze({userId:claims.sub,clientId,resource});
}
