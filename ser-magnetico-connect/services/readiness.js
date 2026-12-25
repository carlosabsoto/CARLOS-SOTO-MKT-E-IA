/**
 * Diagnóstico passivo, sem tokens nem segredos.
 * Um flag de configuração nunca equivale a um OAuth real validado.
 */
import {configurarClienteConnect} from "./connectClientPolicy.js";
const ISSUER=/^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1$/;
export function checarPreparacaoHml(env={}){
 const issuer=(env.SER_MAGNETICO_OAUTH_ISSUER||"").replace(/\/$/,"");
 const checks={
  oauthIssuerConfigured:ISSUER.test(issuer),
  publishableKeyConfigured:typeof env.SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY==="string"
    &&env.SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_"),
  staticClientConfigured:false,
  entitlementModeFixture:env.SER_MAGNETICO_HML_ENTITLEMENT_MODE==="eduzz_fixture",
  gatewayEnabled:env.SER_MAGNETICO_HML_GATE_ENABLED==="true",
  adminEnabled:env.SER_MAGNETICO_HML_ADMIN_ENABLED==="true"
 };
 try{configurarClienteConnect(env);checks.staticClientConfigured=true;}catch{}
 const missing=Object.entries(checks).filter(([key,ok])=>key!=="adminEnabled"&&!ok).map(([key])=>key);
 return Object.freeze({
  service:"ser-magnetico-connect-hml",
  phase:"oauth-integration",
  readyForChatGPT:false,
  liveOAuthVerified:false,
  liveLicenseVerified:false,
  realEmailPilotSupported:false,
  pilotBlockers:Object.freeze([
   "oauth_client_not_yet_registered_or_verified",
   "fixture_only_emails_cannot_receive_real_verification",
   "live_license_model_not_activated",
   "external_chatgpt_connection_not_validated"
  ]),
  readiness:"pending_real_oauth_pilot",
  checks:Object.freeze(checks),
  pendingConfiguration:Object.freeze(missing),
  // Nunca imprimir valores de tokens, client_id, chave, emails ou segredos.
 });
}
