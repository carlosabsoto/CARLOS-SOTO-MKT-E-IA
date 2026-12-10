import test from "node:test";
import assert from "node:assert/strict";
import { autorizado } from "../api/mcp.js";

const secret = "0123456789abcdef0123456789abcdef";

test("recusa conexão sem segredo configurado", () => {
  assert.equal(autorizado({ authorization: "Bearer " + secret }, undefined), false);
  assert.equal(autorizado({}, ""), false);
  assert.equal(autorizado({}, "curto"), false);
});

test("rejeita chamadas sem Bearer ou com segredo errado", () => {
  assert.equal(autorizado({}, secret), false);
  assert.equal(autorizado({ authorization: "Basic " + secret }, secret), false);
  assert.equal(autorizado({ authorization: "Bearer outrosegredo" }, secret), false);
});

test("permite somente Bearer com segredo correto", () => {
  assert.equal(autorizado({ authorization: "Bearer " + secret }, secret), true);
});
