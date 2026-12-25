/**
 * Orquestrador fail-closed: token JWT deve ter passado por verificação criptográfica
 * no MCP antes de entrar aqui. Não aceita e-mail ou user_id vindos dos argumentos da ferramenta.
 * executarVinculo deve ser um adapter PRIVADO autenticado, não uma RPC pública.
 */
import {consultarIdentidadeConfirmada} from "./verifiedIdentity.js";
export async function vincularMatriculaDaSessao({
 token,sub,issuer,publishableKey,
 fetchImpl=fetch,executarVinculo
}){
 if(typeof executarVinculo!=="function")throw new Error("identity_link_adapter_unavailable");
 const identity=await consultarIdentidadeConfirmada({
  token,sub,issuer,publishableKey,fetchImpl
 });
 const result=await executarVinculo({
  authUserId:identity.userId,verifiedEmail:identity.verifiedEmail
 });
 if(result?.vinculado!==true||result.user_id!==identity.userId||
 !/^EDZ-[0-9]{4,}$/.test(result.aluno??"")||
 result.origem!=="eduzz_simulado")
 throw new Error("identity_link_not_confirmed");
 return Object.freeze({vinculado:true,userId:identity.userId,alunoFicticio:result.aluno});
}
