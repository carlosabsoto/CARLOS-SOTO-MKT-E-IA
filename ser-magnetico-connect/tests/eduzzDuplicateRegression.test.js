import test from "node:test";
import assert from "node:assert/strict";
import {analisarCsvEduzz} from "../services/eduzzCsv.js";
const head="ID Aluno;Nome do aluno;E-mail do aluno;Curso;Status";
const line=(email)=>"EDZ-2001;Ana Fictícia;"+email+";DAM;Ativo";
test("terceira linha não reabilita matrícula com duplicidade conflitante",()=>{
 const csv=[head,line("ana@example.invalid"),line("outra@example.invalid"),line("outra@example.invalid")].join("\n");
 const p=analisarCsvEduzz(csv,{mapaCursos:{"DAM":"dam-rapido"}});
 assert.equal(p.unicas,1);
 assert.equal(p.candidatas,0);
 assert.equal(p.semLiberacao,1);
 assert.equal(p.registros[0].conflito,true);
 assert.equal(p.invalidas,1);
});
