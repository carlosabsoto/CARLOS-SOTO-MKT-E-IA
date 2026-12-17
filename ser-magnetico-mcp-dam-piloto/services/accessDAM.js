/** Somente modo explicitamente ativado no servidor; matrícula verificada em cada solicitação. */
export async function checkDAMAccess(token,{env=process.env,fetchImpl=fetch}={}){
  if(env.SER_MAGNETICO_DAM_ACCESS_MODE!=="database")
    throw new Error("Controle por banco não ativado.");
  const issuer=env.SER_MAGNETICO_OAUTH_ISSUER||"";
  const key=env.SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY||"";
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1\/?$/.test(issuer) ||
      !key.startsWith("sb_publishable_"))throw new Error("Supabase DAM não configurado.");
  const resp=await fetchImpl(issuer.replace(/\/auth\/v1\/?$/,"")+
    "/rest/v1/rpc/sm_tenho_acesso",{
    method:"POST",
    headers:{"Content-Type":"application/json",Accept:"application/json",
      apikey:key,Authorization:"Bearer "+token},
    body:JSON.stringify({p_produto:"dam-rapido"}),
    signal:AbortSignal.timeout(6000)
  });
  if(!resp.ok)throw new Error("Falha ao verificar a matrícula DAM.");
  const v=await resp.json();
  if(typeof v!=="boolean")throw new Error("Resposta inesperada do controle de acesso.");
  return v;
}
