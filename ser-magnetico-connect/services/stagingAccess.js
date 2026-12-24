import {createRemoteJWKSet,jwtVerify} from "jose";
import {consultarIdentidadeConfirmada} from "./verifiedIdentity.js";
const RESOURCE="https://ser-magnetico-connect-hml.vercel.app/mcp-oauth";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let jwks;
export async function autorizarDam({token,env=process.env,fetchImpl=fetch}){
 if(env.SER_MAGNETICO_HML_GATE_ENABLED!=="true")return {status:503,error:"gate_not_activated"};
 const issuer=(env.SER_MAGNETICO_OAUTH_ISSUER||"").replace(/\/$/,"");
 const key=env.SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY||"";
 const allowed=(env.SER_MAGNETICO_HML_ALLOWED_CLIENT_IDS||"").split(",").map(x=>x.trim()).filter(Boolean);
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1$/.test(issuer)||
 !key.startsWith("sb_publishable_")||allowed.length===0||allowed.some(x=>!UUID.test(x)))
 return {status:503,error:"auth_configuration_incomplete"};
 let claims;
 try{
  const uri=issuer+"/.well-known/jwks.json";
  jwks??=createRemoteJWKSet(new URL(uri),{timeoutDuration:5000,cooldownDuration:30000});
  ({payload:claims}=await jwtVerify(token,jwks,{issuer,audience:RESOURCE,
   algorithms:["RS256","ES256"],clockTolerance:5,requiredClaims:["sub","exp","iat","iss","aud"]}));
  if(!UUID.test(claims.sub??"")||!UUID.test(claims.client_id??"")||
   claims.role!=="authenticated"||claims.is_anonymous===true||
   !allowed.includes(claims.client_id))throw Error("Acesso inválido");
 }catch{return {status:403,error:"oauth_token_not_authorized"};}
 try{
  // A conta deve existir, ter e-mail confirmado e coincidir com o sub assinado.
  // Não confiar em email enviado pelo ChatGPT ou em claims editáveis.
  await consultarIdentidadeConfirmada({
   token,sub:claims.sub,issuer,publishableKey:key,fetchImpl
  });
 }catch{return {status:403,error:"identity_not_verified"};}
 try{
  const response=await fetchImpl(issuer.replace(/\/auth\/v1$/,"")+"/rest/v1/rpc/sm_tenho_acesso_v2",{
   method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json",apikey:key,Authorization:"Bearer "+token},
   body:JSON.stringify({p_produto:"dam-rapido"}),signal:AbortSignal.timeout(6000)
  });
  if(!response.ok)return {status:503,error:"license_verification_unavailable"};
  const ok=await response.json();
  if(ok===true)return {status:200,sub:claims.sub};
  if(ok===false)return {status:403,error:"dam_license_inactive"};
  return {status:503,error:"license_verification_unavailable"};
 }catch{return {status:503,error:"license_verification_unavailable"};}
}
