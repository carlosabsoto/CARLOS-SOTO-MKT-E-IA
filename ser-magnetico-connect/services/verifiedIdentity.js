/**
 * Identidade confiável do usuário que acessa o MCP.
 * Token JWT já deve ter assinatura/issuer/audience verificados ANTES desta etapa.
 * Confirma a sessão e o e-mail no Supabase Auth (não aceita e-mail de tool args).
 * O e-mail é apenas candidato a vínculo com matrícula; não é uma concessão de acesso.
 */
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ISSUER=/^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1$/;
export async function consultarIdentidadeConfirmada({
  token,sub,issuer,publishableKey,fetchImpl=fetch
}){
 if(typeof token!=="string"||!/^[A-Za-z0-9._~+/-]+=*$/.test(token)||
 !UUID.test(sub??"")||!ISSUER.test(issuer??"")||
 typeof publishableKey!=="string"||!publishableKey.startsWith("sb_publishable_"))
 throw new Error("identity_configuration_invalid");
 let response;
 try{
  response=await fetchImpl(issuer+"/user",{
   method:"GET",headers:{Accept:"application/json",
    apikey:publishableKey,Authorization:"Bearer "+token},
   signal:AbortSignal.timeout(6000)
  });
 }catch{throw new Error("identity_lookup_unavailable");}
 if(!response?.ok)throw new Error("identity_lookup_unavailable");
 let user;
 try{user=await response.json();}catch{throw new Error("identity_response_invalid");}
 if(!user||user.id!==sub||user.is_anonymous===true||
   typeof user.email!=="string"||
   typeof user.email_confirmed_at!=="string"||
   !Number.isFinite(Date.parse(user.email_confirmed_at)))
 throw new Error("identity_not_confirmed");
 const email=user.email.normalize("NFKC").trim().toLowerCase();
 if(email.length>254||!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email))
 throw new Error("identity_email_invalid");
 return Object.freeze({userId:sub,verifiedEmail:email});
}
