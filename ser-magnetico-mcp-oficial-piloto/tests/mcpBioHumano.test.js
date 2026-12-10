import test from "node:test";
import assert from "node:assert/strict";
import { prepararRastreioBioHumano, executarRastreioBioHumano } from "../services/mcpBioHumano.js";

test("normaliza, ordena e deduplica sem misturar categorias", () => {
  const payload = prepararRastreioBioHumano({
    paresEmocionais: [74, 6, 6, 31],
    reservatorios: [18, 3],
    paresSistema: [{ sistema: 15, par: 8 }, { sistema: 2, par: 3 }, { sistema: 2, par: 3 }],
    sistemas: [15],
    protocolos: [18, 1]
  });
  assert.equal(payload.curso, "bio-humano");
  assert.deepEqual(payload.dados.paresEmocionais, [6, 31, 74]);
  assert.deepEqual(payload.dados.reservatorios, [3, 18]);
  assert.deepEqual(payload.dados.sistemas, [2, 15]);
  assert.deepEqual(payload.dados.paresSistema, [{ sistema: 2, par: 3 }, { sistema: 15, par: 8 }]);
  assert.deepEqual(payload.dados.rastreioGeral, []);
  assert.deepEqual(payload.dados.protocolos, [1, 18]);
});

test("rejeita números inválidos antes de consultar a API", async () => {
  let calls = 0;
  await assert.rejects(
    executarRastreioBioHumano({ paresEmocionais: [96] }, {
      fetchImpl: async () => { calls++; throw new Error("não deveria chamar"); }
    }),
    /paresEmocionais/
  );
  assert.equal(calls, 0);
  assert.throws(() => prepararRastreioBioHumano({ protocolos: [20] }), /protocolos/);
  assert.throws(() => prepararRastreioBioHumano({ paresSistema: [{ sistema: 32, par: 1 }] }), /sistema inválido/);
  assert.throws(() => prepararRastreioBioHumano({ desconhecido: [1] }), /Campo não permitido/);
});

test("consulta uma só vez e devolve os blocos na ordem e texto originais", async () => {
  let calls = 0;
  const expected = ["COMPLEXOS E PROTOCOLOS", "Bloco integral com acentos: emoção", "SISTEMAS", "Par 3"];
  const fetchImpl = async (url, options) => {
    calls++;
    assert.equal(url.pathname, "/api/rastreio");
    assert.equal(options.method, "POST");
    assert.equal(JSON.parse(options.body).curso, "bio-humano");
    return {
      ok: true,
      json: async () => ({
        success: true, curso: "bio-humano", resultado: expected, erro: null, retry: false
      })
    };
  };
  const response = await executarRastreioBioHumano({ sistemas: [2], paresSistema: [{ sistema: 2, par: 3 }] }, { fetchImpl });
  assert.equal(calls, 1);
  assert.deepEqual(response.resultado, expected);
  assert.equal(response.success, true);
});

test("retorno sem conteúdo preserva erro do agregador", async () => {
  const response = await executarRastreioBioHumano({}, {
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        success: false, curso: "bio-humano", resultado: [],
        erro: "Nenhum conteúdo foi montado pelo aggregator.", retry: true
      })
    })
  });
  assert.equal(response.success, false);
  assert.match(response.erro, /Nenhum conteúdo/);
});
