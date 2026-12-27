/**
 * Explicitly restrict HML entitlement to a fictional student snapshot.
 * This is NOT the production license engine.
 */
export function validarModoLicencaHml({identity,env={}}){
 if(env.SER_MAGNETICO_HML_ENTITLEMENT_MODE!=="eduzz_fixture"||
  typeof identity?.verifiedEmail!=="string"||
  !/^[^@\s]+@example\.invalid$/.test(identity.verifiedEmail))
 return {status:503,error:"hml_fixture_only"};
 return {status:200};
}
