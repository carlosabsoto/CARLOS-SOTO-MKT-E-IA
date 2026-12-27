import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/rastreio.js";
import {consultarItemCatalogoGitHub} from "../services/githubService.js";

const response=(status,body)=>({
  status,ok:status>=200&&status<300,
  arrayBuffer:async()=>Uint8Array.from(Buffer.from(body)).buffer.slice(
    Uint8Array.from(Buffer.from(body)).byteOffset,
    Uint8Array.from(Buffer.from(body)).byteOffset+Buffer.byteLength(body)
  )
});
async function executar(dados,remote,curso="dam"){
  const original=globalThis.fetch;
  globalThis.fetch=remote;
  const res={
    statusCode:200,
    status(n){this.statusCode=n;return this;},
    json(payload){this.body=payload;return this;}
  };
  try {await handler({method:"POST",body:{curso,dados}},res);return res;}
  finally{globalThis.fetch=original;}
}
test("404 no catálogo é inexistente, indisponibilidade 503 jamais é inexistente",async()=>{
 const found=await consultarItemCatalogoGitHub("DAM/CARTAS/CARTA-999.txt",{
  fetchImpl:async()=>({status:404,ok:false})
 });
 assert.deepEqual(found,{encontrado:false,conteudo:""});
 await assert.rejects(consultarItemCatalogoGitHub("DAM/CARTAS/CARTA-1.txt",{
  fetchImpl:async()=>({status:503,ok:false})
 }),/catalogo_indisponivel/);
});
test("DAM área sistêmica 5 inexistente é identificada, outros conteúdos são preservados",async()=>{
 const r=await executar({areasSistemicas:[1,5],cartas:[999]},async(url)=>{
  if(url.endsWith("AREA-SISTEMICA-1.txt"))return response(200,"ÁREA SISTÊMICA 1 — CONTEÚDO ORIGINAL.");
  return {status:404,ok:false};
 });
 assert.equal(r.statusCode,200);
 assert.equal(r.body.success,true);
 assert.deepEqual(r.body.naoEncontrados,[
  {categoria:"cartas",codigo:999,motivo:"nao_existe_nos_materiais_do_curso"},
  {categoria:"areasSistemicas",codigo:5,motivo:"nao_existe_nos_materiais_do_curso"}
 ]);
 assert.ok(r.body.resultado.some(x=>x.includes("ÁREA SISTÊMICA 1 — CONTEÚDO ORIGINAL.")));
 assert.ok(r.body.resultado.some(x=>x.includes("Área sistêmica 5: não existe nos materiais do curso")));
 assert.ok(r.body.resultado.some(x=>x.includes("Carta 999: não existe nos materiais do curso")));
});
test("todos os códigos inexistentes retornam identificação explícita sem inventar conteúdo",async()=>{
 const r=await executar({cartas:[999],ativacoes:[999]},async()=>({status:404,ok:false}));
 assert.equal(r.statusCode,200);
 assert.equal(r.body.success,true);
 assert.equal(r.body.naoEncontrados.length,2);
 assert.equal(r.body.resultado.length,2);
 assert.ok(r.body.resultado.every(x=>x.includes("não existe nos materiais do curso")));
});
test("falha de rede não é confundida com código inexistente",async()=>{
 const r=await executar({cartas:[15]},async()=>({status:503,ok:false}));
 assert.equal(r.statusCode,503);
 assert.equal(r.body.success,false);
 assert.equal(r.body.retry,true);
 assert.deepEqual(r.body.naoEncontrados,[]);
 assert.match(r.body.erro,/temporariamente indisponível/);
});

test("par emocional 999 de Bio Humano é explicitamente inexistente",async()=>{
 const r=await executar({paresEmocionais:[999]},async()=>({status:404,ok:false}),"bio-humano");
 assert.equal(r.statusCode,200);
 assert.equal(r.body.success,true);
 assert.equal(r.body.naoEncontrados[0].categoria,"paresEmocionais");
 assert.match(r.body.resultado.join(""),/Par emocional 999: não existe nos materiais do curso bio-humano/);
});
test("outro curso: portal inexistente também é indicado sem interpretação",async()=>{
 const r=await executar({portais:[999]},async()=>({status:404,ok:false}),"espiritos-miasmas");
 assert.equal(r.statusCode,200);
 assert.equal(r.body.naoEncontrados[0].categoria,"fechamentoPortais");
 assert.match(r.body.resultado.join(""),/Portal 999: não existe nos materiais do curso espiritos-miasmas/);
});
test("arquivo vazio é ausência, HTTP 403 é indisponibilidade (não ausência)",async()=>{
 const blank=await consultarItemCatalogoGitHub("DAM/AREAS-SISTEMICAS/AREA-SISTEMICA-5.txt",{
  fetchImpl:async()=>response(200,"  \n")
 });
 assert.equal(blank.encontrado,false);
 await assert.rejects(consultarItemCatalogoGitHub("DAM/CARTAS/CARTA-15.txt",{
  fetchImpl:async()=>({status:403,ok:false})
 }),/catalogo_indisponivel/);
});
