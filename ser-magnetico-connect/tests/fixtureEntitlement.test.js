import test from "node:test";
import assert from "node:assert/strict";
import {validarModoLicencaHml} from "../services/fixtureEntitlement.js";
const email=e=>({verifiedEmail:e});
test("only explicitly enabled fixture mode accepts fictional confirmed identity",()=>{
 assert.deepEqual(validarModoLicencaHml({identity:email("ana@example.invalid"),
 env:{SER_MAGNETICO_HML_ENTITLEMENT_MODE:"eduzz_fixture"}}),{status:200});
});
test("blocks real domains, subdomains, missing identity, and disabled mode",()=>{
 for(const e of ["ana@gmail.com","ana@sub.example.invalid","ana@example.invalid.attacker.com",null]){
  assert.equal(validarModoLicencaHml({identity:email(e),env:{
   SER_MAGNETICO_HML_ENTITLEMENT_MODE:"eduzz_fixture"}}).status,503);
 }
 assert.equal(validarModoLicencaHml({identity:email("ana@example.invalid"),env:{}}).status,503);
});
