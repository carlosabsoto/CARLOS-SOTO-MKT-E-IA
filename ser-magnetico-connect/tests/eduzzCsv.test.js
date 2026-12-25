import test from "node:test";
import assert from "node:assert/strict";
import {analisarCsvEduzz} from "../services/eduzzCsv.js";
const mapaCursos={"DAM":"dam-rapido","Bio Humano":"bio-humano","Bio PET":"bio-pet","Espíritos e Miasmas":"espiritos-miasmas"};
const exemplo="ID Aluno;Nome do aluno;E-mail do aluno;Curso;Status\nEDZ-1001;Ana Exemplo;ana.exemplo@example.invalid;DAM;Ativo\nEDZ-1001;Ana Exemplo;ana.exemplo@example.invalid;Bio Humano;Ativo\nEDZ-1002;Beatriz Demonstração;beatriz@example.invalid;DAM;Cancelado\nEDZ-1003;Carla Piloto;carla@example.invalid;Bio PET;Ativo\nEDZ-1004;Daniela Modelo;daniela@example.invalid;Espíritos e Miasmas;Pendente\nEDZ-1005;Eva Teste;eva@example.invalid;Curso Novo;Ativo\nEDZ-1006;Flávia Simulação;flavia@example.invalid;DAM;Status Indefinido\nEDZ-1001;Ana Exemplo;ana.exemplo@example.invalid;DAM;Ativo\n";
test("análise fictícia importa sem gravar nem conceder tokens",()=>{
 const result=analisarCsvEduzz(exemplo,{mapaCursos});
 assert.equal(result.modo,"somente_previa");
 assert.equal(result.totalLinhas,8);
 assert.equal(result.unicas,7);
 assert.equal(result.duplicadas,1);
 assert.equal(result.candidatas,3);
 assert.equal(result.semLiberacao,4);
 assert.deepEqual(result.cursosSemMapa,["Curso Novo"]);
 assert.deepEqual(result.statusDesconhecidos,["Status Indefinido"]);
});
test("CSV com cabeçalhos BOM, campos entre aspas e vírgula",()=>{
 const csv='\uFEFFID Aluno,Nome do aluno,E-mail do aluno,Curso,Status\nX-1,"Teste, Um",teste@example.invalid,DAM,Ativo';
 const r=analisarCsvEduzz(csv,{mapaCursos});assert.equal(r.candidatas,1);assert.equal(r.registros[0].nome,"Teste, Um");
});
test("não libera curso sem mapeamento ou status desconhecido",()=>{
 const csv='ID Aluno;Nome do aluno;E-mail do aluno;Curso;Status\nX;Teste;teste@example.invalid;Outro;Ativo\nY;Teste;teste@example.invalid;DAM;Livre';
 const r=analisarCsvEduzz(csv,{mapaCursos});assert.equal(r.candidatas,0);
});
test("duplicidade conflitante bloqueia concessão",()=>{
 const csv='ID Aluno;Nome do aluno;E-mail do aluno;Curso;Status\nX;Teste;teste@example.invalid;DAM;Ativo\nX;Teste;teste@example.invalid;DAM;Cancelado';
 const r=analisarCsvEduzz(csv,{mapaCursos});assert.equal(r.candidatas,0);assert.equal(r.invalidas,1);
});
test("arquivo malformado e mapa de curso inválido falham fechados",()=>{
 assert.throws(()=>analisarCsvEduzz('id;email\nX;Y',{mapaCursos}));
 assert.throws(()=>analisarCsvEduzz(exemplo,{mapaCursos:{DAM:"superadmin"}}));
 assert.throws(()=>analisarCsvEduzz('ID Aluno;Nome do aluno;E-mail do aluno;Curso;Status\n1;"X;teste@example.invalid;DAM;Ativo',{mapaCursos}));
});
