import {createRemoteJWKSet,jwtVerify} from "jose";
import {consultarIdentidadeConfirmada} from "./verifiedIdentity.js";
import {validarClienteConnect,configurarClienteConnect} from "./connectClientPolicy.js";
const RESOURCE="https://ser-magnetico-connect-hml.vercel.app/mcp-oauth";
let jwks;
const PRODUTOS=new Set(["bio-humano","dam-rapido","bio-pet","espiritos-miasmas"]);
export async function autorizarProduto({token,produto,env=process.env,fetchImpl=fetch}){
 if(!PRODUTOS.has(produto))return {status:403,error:"product_not_authorized"};
 if(env.SER_MAGNETICO_HML_GATE_ENABLED!=="true")return {status:503,error:"gate_not_activated"};
 const issuer=(env.SER_MAGNETICO_OAUTH_ISSUER||"").replace(/\/$/,"");
 const key=env.SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY||"";
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1$/.test(issuer)||
 !key.startsWith("sb_publishable_"))
 return {status:503,error:"auth_configuration_incomplete"};
 try{configurarClienteConnect(env);}
 catch{return {status:503,error:"connect_static_client_not_configured"};}
 let claims;
 try{
  const uri=issuer+"/.well-known/jwks.json";
  jwks??=createRemoteJWKSet(new URL(uri),{timeoutDuration:5000,cooldownDuration:30000});
  ({payload:claims}=await jwtVerify(token,jwks,{issuer,audience:RESOURCE,
   algorithms:["RS256","ES256"],clockTolerance:5,requiredClaims:["sub","exp","iat","iss","aud"]}));
  validarClienteConnect(claims,env);
 }catch{return {status:403,error:"oauth_token_not_authorized"};}
 try{
  // A conta deve existir, ter e-mail confirmado e coincidir com o sub assinado.
  // Não confiar em email enviado pelo ChatGPT ou em claims editáveis.
  const identity=await consultarIdentidadeConfirmada({
   token,sub:claims.sub,issuer,publishableKey:key,fetchImpl
  });
  // A rota HML não aceita emails reais nem libera licenças operacionais.
  if(env.SER_MAGNETICO_HML_ENTITLEMENT_MODE!=="eduzz_fixture"||
     !identity.verifiedEmail.endsWith("@example.invalid"))
   return {status:503,error:"hml_fixture_only"};
 }catch{return {status:403,error:"identity_not_verified"};}
 try{
  const response=await fetchImpl(issuer.replace(/\/auth\/v1$/,"")+"/rest/v1/rpc/sm_connect_hml_minha_permissao_v2",{
   method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json",apikey:key,Authorization:"Bearer "+token},
   body:JSON.stringify({p_produto:produto}),signal:AbortSignal.timeout(6000)
  });
  if(!response.ok)return {status:503,error:"license_verification_unavailable"};
  const ok=await response.json();
  if(ok===true)return {status:200,sub:claims.sub};
  if(ok===false)return {status:403,error:"license_inactive"};
  return {status:503,error:"license_verification_unavailable"};
 }catch{return {status:503,error:"license_verification_unavailable"};}
}

// Compatibilidade com o MCP DAM existente; nunca escolher produto por argumento do cliente.
export async function autorizarDam(opcoes){return autorizarProduto({...opcoes,produto:"dam-rapido"});}
