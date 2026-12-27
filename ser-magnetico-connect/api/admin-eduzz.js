import {confirmarCsvHml,previsualizarCsvHml,validarAdministradorHml,ImportError}
 from "../services/adminImport.js";

export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 res.setHeader("Content-Security-Policy","default-src 'none';frame-ancestors 'none'");
 if(req.method==="GET"){
  if(process.env.SER_MAGNETICO_HML_ADMIN_ENABLED!=="true")
   return res.status(503).json({error:"admin_not_enabled"});
  const issuer=(process.env.SER_MAGNETICO_OAUTH_ISSUER||"").replace(/\/$/,"");
  const key=process.env.SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY||"";
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1$/.test(issuer)||
    !key.startsWith("sb_publishable_"))return res.status(503).json({error:"admin_config_missing"});
  return res.status(200).json({supabaseUrl:issuer.replace(/\/auth\/v1$/,""),publishableKey:key});
 }
 if(req.method!=="POST"){res.setHeader("Allow","GET, POST");return res.status(405).json({error:"method_not_allowed"});}
 const auth=/^Bearer\s+([A-Za-z0-9._~+/-]+=*)$/i.exec(req.headers?.authorization||"");
 if(!auth)return res.status(401).json({error:"admin_login_required"});
 const body=req.body;
 if(!body||typeof body!=="object"||typeof body.csv!=="string"||
  body.csv.length>2_000_000)return res.status(400).json({error:"invalid_csv"});
 try{
  // Both preview and confirmation require actual DB admin membership.
  await validarAdministradorHml({token:auth[1]});
  if(body.action==="preview"){
   const {hash,preview}=previsualizarCsvHml(body.csv);
   return res.status(200).json({hash,preview});
  }
  if(body.action==="confirm"&&typeof body.hash==="string"){
   const result=await confirmarCsvHml({csv:body.csv,confirmHash:body.hash,token:auth[1]});
   return res.status(200).json(result);
  }
  return res.status(400).json({error:"invalid_action"});
 }catch(err){
  const status=err instanceof ImportError?err.status:500;
  return res.status(status).json({error:err instanceof ImportError?err.code:"admin_operation_failed"});
 }
}
