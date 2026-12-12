import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/mcp-oauth.js";

function response() {
  const headers = {};
  return {
    headers, statusCode: 200, body: null,
    setHeader(name, value) { headers[name.toLowerCase()] = value; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
    end() { return this; }
  };
}

function withOAuthEnv(callback) {
  const names = [
    "SER_MAGNETICO_OAUTH_ISSUER",
    "SER_MAGNETICO_OAUTH_JWKS_URL",
    "SER_MAGNETICO_OAUTH_ALLOWED_SUBS",
    "SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS"
  ];
  const old = Object.fromEntries(names.map(name => [name, process.env[name]]));
  process.env.SER_MAGNETICO_OAUTH_ISSUER = "https://auth.example.com/oauth";
  process.env.SER_MAGNETICO_OAUTH_JWKS_URL = "https://auth.example.com/jwks";
  delete process.env.SER_MAGNETICO_OAUTH_ALLOWED_SUBS;
  delete process.env.SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS;
  return Promise.resolve().then(callback).finally(() => {
    for (const name of names) {
      if (old[name] === undefined) delete process.env[name];
      else process.env[name] = old[name];
    }
  });
}

test("sem bearer: 401 com desafio OAuth mesmo antes do registro DCR", async () => {
  await withOAuthEnv(async () => {
    const res = response();
    await handler({ method: "GET", headers: {} }, res);
    assert.equal(res.statusCode, 401);
    assert.match(res.headers["www-authenticate"], /^Bearer resource_metadata=/);
    assert.match(res.headers["www-authenticate"], /scope="openid"/);
  });
});

test("bearer sem allowlists: 503 e nenhuma ferramenta executada", async () => {
  await withOAuthEnv(async () => {
    const res = response();
    await handler({ method: "POST", headers: { authorization: "Bearer exemplo" } }, res);
    assert.equal(res.statusCode, 503);
    assert.equal(res.headers["www-authenticate"], undefined);
  });
});

test("sem issuer/JWKS: endpoint falha fechado", async () => {
  await withOAuthEnv(async () => {
    delete process.env.SER_MAGNETICO_OAUTH_ISSUER;
    const res = response();
    await handler({ method: "GET", headers: {} }, res);
    assert.equal(res.statusCode, 503);
  });
});
