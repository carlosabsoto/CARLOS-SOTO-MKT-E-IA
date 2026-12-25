import test from "node:test";
import assert from "node:assert/strict";
import {checarPreparacaoHml} from "../services/readiness.js";
test("readiness reports missing setup, never claims real OAuth ready",()=>{
 const x=checarPreparacaoHml({});
 assert.equal(x.readyForChatGPT,false);
 assert.equal(x.liveOAuthVerified,false);
 assert.ok(x.pendingConfiguration.includes("staticClientConfigured"));
 assert.equal(JSON.stringify(x).includes("secret"),false);
});
test("even with all flags, live pilot is not falsely reported as complete",()=>{
 const x=checarPreparacaoHml({
  SER_MAGNETICO_OAUTH_ISSUER:"https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1",
  SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_example_secretish_key",
  SER_MAGNETICO_HML_STATIC_CLIENT_ID:"11111111-1111-4111-8111-111111111111",
  SER_MAGNETICO_HML_ENTITLEMENT_MODE:"eduzz_fixture",
  SER_MAGNETICO_HML_GATE_ENABLED:"true",
  SER_MAGNETICO_HML_ADMIN_ENABLED:"true"
 });
 assert.deepEqual(x.pendingConfiguration,[]);
 assert.equal(x.readyForChatGPT,false);
 assert.equal(x.liveLicenseVerified,false);
 assert.equal(JSON.stringify(x).includes("11111111"),false);
 assert.equal(JSON.stringify(x).includes("sb_publishable_"),false);
});
