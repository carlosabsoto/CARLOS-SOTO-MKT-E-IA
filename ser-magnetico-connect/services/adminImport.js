import {createHash} from "node:crypto";
import {createRemoteJWKSet,jwtVerify} from "jose";
import {analisarCsvEduzz} from "./eduzzCsv.js";
import {consultarIdentidadeConfirmada} from "./verifiedIdentity.js";
const MAPA_CURSOS=Object.freeze({"DAM":"dam-rapido","Bio Humano":"bio-humano","Bio PET":"bio-pet","Espíritos e Miasmas":"espiritos-miasmas"});
const ISSUER=/^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1$/;
const JWT=/^[A-Za-z0-9._~+/-]+=*$/;
let cached;
export class ImportError extends Error {
 constructor(status,code){super(code);this.status=status;this.code=code;}
}
function config(env){
 if(env.SER_MAGNETICO_HML_ADMIN_ENABLED!=="true")throw new ImportError(503,"admin_not_enabled");
 const issuer=(env.SER_MAGNETICO_OAUTH_ISSUER||"").replace(/\/$/,"");
 const key=env.SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY||"";
 if(!ISSUER.test(issuer)||!key.startsWith("sb_publishable_"))
 throw new ImportError(503,"admin_config_missing");
 return {issuer,key};
}
function preview(csv){
 const p=analisarCsvEduzz(csv,{mapaCursos:MAPA_CURSOS});
 if(p.invalidas||p.registros.some(r=>r.conflito))
  throw new ImportError(422,"invalid_or_conflicting_rows");
 if(p.registros.some(r=>!/^EDZ-[0-9]{4,}$/.test(r.alunoExternoId)||
 !r.email.endsWith("@example.invalid")))
  throw new ImportError(422,"fictional_records_only");
 const hash=createHash("sha256").update(JSON.stringify(p.registros)).digest("hex");
 return {hash,preview:p};
}
/**
 * Admin login and authorization are separate:
 * - cryptographic Supabase JWT verification + /user confirmed address
 * - DB RPC checks auth.uid() against private admin membership (empty by default).
 * This function never issues tokens or grants operational licenses.
 */
export async function confirmarCsvHml({
 csv,confirmHash,token,env=process.env,fetchImpl=fetch,
 verify=jwtVerify,createJwks=createRemoteJWKSet
}){
 const {issuer,key}=config(env);
 if(typeof token!=="string"||!JWT.test(token)||token.length>16000)
 throw new ImportError(401,"admin_login_required");
 let claims;
 try{
  cached??=createJwks(new URL(issuer+"/.well-known/jwks.json"));
  ({payload:claims}=await verify(token,cached,{issuer,audience:"authenticated",
    algorithms:["RS256","ES256"],requiredClaims:["exp","iat","iss","sub","aud"]}));
  if(!claims||claims.role!=="authenticated"||claims.is_anonymous===true||
  typeof claims.sub!=="string")throw Error("role");
  await consultarIdentidadeConfirmada({
    token,sub:claims.sub,issuer,publishableKey:key,fetchImpl
  });
 }catch{throw new ImportError(401,"admin_identity_invalid");}
 const {hash,preview:result}=preview(csv);
 if(confirmHash!==hash)throw new ImportError(409,"preview_hash_mismatch");
 let response;
 try{
  response=await fetchImpl(issuer.replace(/\/auth\/v1$/,"")+"/rest/v1/rpc/sm_connect_hml_confirmar_lote_v2",{
   method:"POST",
   headers:{"Content-Type":"application/json","Accept":"application/json",
    "apikey":key,"Authorization":"Bearer "+token},
   body:JSON.stringify({p_hash:hash,p_registros:result.registros}),
   signal:AbortSignal.timeout(8500)
  });
 }catch{throw new ImportError(503,"import_database_unavailable");}
 if(response.status===401||response.status===403)throw new ImportError(403,"admin_not_authorized");
 if(!response.ok)throw new ImportError(503,"import_database_error");
 let data;
 try{data=await response.json();}catch{throw new ImportError(503,"import_database_error");}
 if(data?.status!=="confirmado"||data?.somente_homologacao!==true||data?.licencas_geradas!==false||
 typeof data.lote_id!=="string")
 throw new ImportError(503,"import_database_invalid_response");
 return Object.freeze({...data,preview_hash:hash});
}
/**
 * Admin preview needs a verified Supabase identity plus an explicit DB admin grant.
 * Do not accept a merely authenticated student as an administrator.
 */
export async function validarAdministradorHml({
 token,env=process.env,fetchImpl=fetch,verify=jwtVerify,createJwks=createRemoteJWKSet
}){
 const {issuer,key}=config(env);
 if(typeof token!=="string"||!JWT.test(token)||token.length>16000)
 throw new ImportError(401,"admin_login_required");
 let claims;
 try{
  cached??=createJwks(new URL(issuer+"/.well-known/jwks.json"));
  ({payload:claims}=await verify(token,cached,{issuer,audience:"authenticated",
   algorithms:["RS256","ES256"],requiredClaims:["exp","iat","iss","sub","aud"]}));
  if(!claims||claims.role!=="authenticated"||claims.is_anonymous===true||
  typeof claims.sub!=="string")throw Error("role");
  await consultarIdentidadeConfirmada({token,sub:claims.sub,issuer,publishableKey:key,fetchImpl});
 }catch{throw new ImportError(401,"admin_identity_invalid");}
 let response;
 try{response=await fetchImpl(issuer.replace(/\/auth\/v1$/,"")+
 "/rest/v1/rpc/sm_connect_hml_sou_admin_v2",{
 method:"POST",headers:{"Content-Type":"application/json",apikey:key,Authorization:"Bearer "+token},
 body:"{}",signal:AbortSignal.timeout(6000)
 });}catch{throw new ImportError(503,"admin_verification_unavailable");}
 if(!response.ok)throw new ImportError(503,"admin_verification_unavailable");
 let result;try{result=await response.json();}catch{throw new ImportError(503,"admin_verification_unavailable");}
 if(result!==true)throw new ImportError(403,"admin_not_authorized");
 return Object.freeze({userId:claims.sub});
}
export function previsualizarCsvHml(csv){return preview(csv);}
