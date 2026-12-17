import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("ferramenta Bio Humano declara os três annotations como booleanos explícitos", () => {
  const source = readFileSync(new URL("../api/mcp-oauth.js", import.meta.url), "utf8");
  const match = source.match(/server\.registerTool\("executarRastreioBioHumano",\s*\{[\s\S]*?annotations:\s*(\{[^}]+\})/);
  assert.ok(match, "annotations devem constar diretamente na configuração da ferramenta");
  const annotations = match[1];
  assert.match(annotations, /\breadOnlyHint:\s*true\b/);
  assert.match(annotations, /\bdestructiveHint:\s*false\b/);
  assert.match(annotations, /\bopenWorldHint:\s*false\b/);
});
