import test from "node:test";
import assert from "node:assert/strict";
import {prepararRastreioDAM,executarRastreioDAM} from "../services/damProvider.js";

test("organiza listas numéricas, remove duplicações, preserva categorias",()=>{
  const o=prepararRastreioDAM({cartas:[15,0,13,15],areasSistemicas:[2],
    areasDeAtuacao:[8,1],desativacoes:[22,26,42,53,60],
    ativacoes:[1,11,15]});
  assert.equal(o.curso,"dam");
  assert.deepEqual(o.dados.cartas,[0,13,15]);
  assert.deepEqual(o.dados.areasDeAtuacao,[1,8]);
  assert.deepEqual(o.dados.desativacoes,[22,26,42,53,60]);
});
test("sem dados e fora dos intervalos são rejeitados antes da API",async()=>{
  assert.throws(()=>prepararRastreioDAM({}),/ao menos um/);
  assert.throws(()=>prepararRastreioDAM({cartas:[999]}),/fora do intervalo/);
  assert.throws(()=>prepararRastreioDAM({desativacoes:[-1]}),/fora do intervalo/);
  assert.throws(()=>prepararRastreioDAM({cartas:[1],extra:[3]}),/não permitido/);
});
test("consulta uma vez e preserva o texto oficial literal",async()=>{
  let calls=0;
  const original=["CARTA 15\n\nDescrição completa.","ÁREA SISTÊMICA 2\n\nTexto integral."];
  const out=await executarRastreioDAM({cartas:[15],areasSistemicas:[2]},{
    fetchImpl:async(url,opts)=>{
      calls++;
      assert.equal(opts.method,"POST");
      assert.deepEqual(JSON.parse(opts.body),{curso:"dam",dados:{
        cartas:[15],areasSistemicas:[2],areasDeAtuacao:[],desativacoes:[],ativacoes:[]
      }});
      return {ok:true,json:async()=>({success:true,curso:"dam",resultado:original})};
    }
  });
  assert.equal(calls,1);assert.deepEqual(out.resultado,original);
});
test("retorno malformado não é apresentado como resultado oficial",async()=>{
  await assert.rejects(executarRastreioDAM({cartas:[1]},{
    fetchImpl:async()=>({ok:true,json:async()=>({success:true,curso:"dam",resultado:[{texto:"falso"}]})})
  }),/Formato inesperado/);
});

test("texto livre DAM é encaminhado literalmente ao parser oficial",async()=>{
  const raw="Carta da consciência: 15; Área sistêmica: 2; Ativação: 11, 15";
  const r=await executarRastreioDAM({texto:raw},{fetchImpl:async(_,opts)=>{
    assert.deepEqual(JSON.parse(opts.body),{curso:"dam",texto:raw});
    return {ok:true,json:async()=>({success:true,curso:"dam",resultado:["Bloco original"]})};
  }});
  assert.deepEqual(r.resultado,["Bloco original"]);
});
test("texto livre não pode misturar listas numéricas e não aceita vazio",()=>{
  assert.throws(()=>prepararRastreioDAM({texto:""}),/inválido/);
  assert.throws(()=>prepararRastreioDAM({texto:"Carta 15",cartas:[15]}),/não ambos/);
});
