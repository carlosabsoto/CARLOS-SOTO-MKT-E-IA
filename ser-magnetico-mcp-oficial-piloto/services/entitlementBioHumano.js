/**
 * Verificação por solicitação: a suspensão no Supabase bloqueia imediatamente novos rastreios.
 * O token OAuth já foi validado pelo gate (assinatura, audiência, client_id, expiração).
 * Nunca usar service_role nem aceitar autorização apenas do front-end.
 */
export async function consultarDireitoBioHumano(token, {
  env = process.env,
  fetchImpl = fetch
} = {}) {
  if (env.SER_MAGNETICO_ACCESS_MODE !== "database") {
    throw new Error("Modo de autorização por banco não ativado.");
  }
  const issuer = env.SER_MAGNETICO_OAUTH_ISSUER || "";
  const key = env.SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY || "";
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1\/?$/.test(issuer) ||
      !key.startsWith("sb_publishable_")) {
    throw new Error("Consulta de matrícula não configurada.");
  }
  if (!/^[A-Za-z0-9._~+/-]+=*$/.test(token)) {
    throw new Error("Token inválido.");
  }
  const base = issuer.replace(/\/auth\/v1\/?$/, "");
  const response = await fetchImpl(base + "/rest/v1/rpc/sm_tenho_acesso", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
      apikey: key,
      Authorization: "Bearer " + token
    },
    body: JSON.stringify({ p_produto: "bio-humano" }),
    signal: AbortSignal.timeout(6000)
  });
  if (!response.ok) throw new Error("Falha ao verificar matrícula.");
  const result = await response.json();
  if (result !== true && result !== false) throw new Error("Resposta inesperada da autorização.");
  return result;
}
