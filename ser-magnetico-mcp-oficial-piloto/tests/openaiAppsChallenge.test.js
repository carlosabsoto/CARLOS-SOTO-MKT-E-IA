import test from "node:test";
import assert from "node:assert/strict";
import handler, { OPENAI_APPS_CHALLENGE } from "../api/openai-apps-challenge.js";

function response() {
  const headers = {};
  return {
    headers, statusCode: 200, body: undefined,
    setHeader(name, value) { headers[name.toLowerCase()] = value; },
    status(code) { this.statusCode = code; return this; },
    end(body) { this.body = body; return this; }
  };
}

test("GET publica texto literal do desafio da OpenAI, sem autenticação", () => {
  const res = response();
  handler({ method: "GET" }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body, "00WzsDA53FpFz9XkNV5Wv3SQDb8ILnWr2mbadyHvGyY");
  assert.equal(res.body, OPENAI_APPS_CHALLENGE);
  assert.match(res.headers["content-type"], /^text\/plain/);
});

test("endpoint de verificação aceita somente GET", () => {
  const res = response();
  handler({ method: "POST" }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, "GET");
  assert.equal(res.body, undefined);
});
