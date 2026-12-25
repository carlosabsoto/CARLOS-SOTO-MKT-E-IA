/**
 * Camada compartilhável de autorização multiusuário. Não faz autenticação:
 * chame APENAS depois de verificar assinatura, aud, iss, exp, role e client_id
 * do JWT e de vincular o cliente OAuth ao MCP correto.
 * Token da própria aluna é encaminhado à função Supabase com RLS/auth.uid().
 * Falha FECHADA quando não houver autorização.
 */
export const PRODUTOS = Object.freeze({
  dam: "dam-rapido",
  // Os outros slugs DEVEM ser confirmados com o cadastro real antes do rollout.
});

export async function consultarPermissao(token, produto, {env=process.env, fetchImpl=fetch, rpc="sm_tenho_acesso"}={}) {
  if(typeof produto!=="string" || !/^[a-z0-9-]{1,64}$/.test(produto)) throw new Error("Produto inválido.");
  if(typeof token!=="string" || !/^[A-Za-z0-9._~+/-]+=*$/.test(token)) throw new Error("Token inválido.");
  if(!["sm_tenho_acesso","sm_tenho_acesso_v2"].includes(rpc)) throw new Error("RPC de matrícula não permitida.");
  const issuer=env.SER_MAGNETICO_OAUTH_ISSUER??"";
  const key=env.SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY??"";
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1\/?$/.test(issuer)||!key.startsWith("sb_publishable_"))throw new Error("Configuração de matrícula ausente.");
  const base=issuer.replace(/\/auth\/v1\/?$/,"");
  const response=await fetchImpl(base+"/rest/v1/rpc/"+rpc,{
    method:"POST",
    headers:{"Content-Type":"application/json","Accept":"application/json",apikey:key,Authorization:"Bearer "+token},
    body:JSON.stringify({p_produto:produto}),
    signal:AbortSignal.timeout(6000)
  });
  if(!response.ok)throw new Error("Falha na validação da matrícula.");
  const result=await response.json();
  if(typeof result!=="boolean")throw new Error("Resposta de matrícula inválida.");
  return result;
}
