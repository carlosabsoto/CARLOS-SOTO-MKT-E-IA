import test from "node:test";
import assert from "node:assert/strict";
import { prepararRastreioDam, consultarRastreioDam, formatarBlocosDam } from "../services/mcpDam.js";

const exemplo = {
  cartas: [15],
  areasSistemicas: [1, 4, 5],
  areasDeAtuacao: [1, 6],
  desativacoes: [3, 10, 13, 48, 60],
  ativacoes: [1, 5, 13, 18, 23]
};

test("normaliza números DAM sem perder categorias", () => {
  const payload=prepararRastreioDam({...exemplo,cartas:[16,15,16]});
  assert.equal(payload.curso,"dam");
  assert.deepEqual(payload.dados.cartas,[15,16]);
  assert.deepEqual(payload.dados.areasSistemicas,[1,4,5]);
  assert.deepEqual(payload.dados.desativacoes,[3,10,13,48,60]);
});
test("não inventa categorias, códigos ou significados", () => {
  assert.throws(()=>prepararRastreioDam({inventado:[3]}),/desconhecido/);
  assert.throws(()=>prepararRastreioDam({cartas:[0]}),/inteiros positivos/);
  assert.throws(()=>prepararRastreioDam({cartas:[1.5]}),/inteiros positivos/);
  assert.throws(()=>prepararRastreioDam({}),/ao menos um/);
});
test("consulta uma vez a API oficial e preserva resposta integral", async () => {
  let calls=0;
  const original={success:true,curso:"dam",resultado:["CONTEÚDO ORIGINAL\n","PERGUNTAS COMPLETAS\nDESCRIÇÃO SEM CORTE"]};
  const actual=await consultarRastreioDam({cartas:[16],desativacoes:[3]},{
    fetchImpl:async(url,opts)=>{
      calls++;
      assert.match(url,/^https:\/\//);
      assert.deepEqual(JSON.parse(opts.body),{curso:"dam",dados:{cartas:[16],areasSistemicas:[],areasDeAtuacao:[],desativacoes:[3],ativacoes:[]}});
      return {ok:true,json:async()=>original};
    }
  });
  assert.equal(calls,1);
  assert.deepEqual(actual,original);
});
test("falha fechada para dados de outro curso ou erro do agregador",async()=>{
  await assert.rejects(consultarRastreioDam({cartas:[1]},{
    fetchImpl:async()=>({ok:true,json:async()=>({success:true,curso:"bio-humano"})})
  }),/não confirmou/);
  await assert.rejects(consultarRastreioDam({cartas:[1]},{
    fetchImpl:async()=>({ok:false,status:503})
  }),/503/);
});
test("nunca envia dados para URL HTTP ou com credenciais",async()=>{
  await assert.rejects(consultarRastreioDam({cartas:[1]},{url:"http://example.com/api"}),/HTTPS/);
  await assert.rejects(consultarRastreioDam({cartas:[1]},{url:"https://user:pass@example.com/api"}),/HTTPS/);
});

test("reconstitui bloco dividido em 4000 caracteres sem adicionar separadores nem perder texto", () => {
  const a = "A".repeat(4000);
  const b = "nto você puxa.\nAgora expanda.\n";
  const c = "Áreas Sistêmicas\nÁREA SISTÊMICA 2\n";
  assert.equal(formatarBlocosDam([a,b,c]), a+b+c);
  assert.equal(formatarBlocosDam([a,b,c]).length, a.length+b.length+c.length);
  assert.throws(()=>formatarBlocosDam(["certo",{texto:"incorreto"}]),/inválidos/);
});
test("API rejeita resposta sucesso com resultado de formato inesperado",async()=>{
  await assert.rejects(consultarRastreioDam({cartas:[16]},{fetchImpl:async()=>({ok:true,json:async()=>({success:true,curso:"dam",resultado:{bloco:"incorreto"}})})}),/não confirmou/);
});
