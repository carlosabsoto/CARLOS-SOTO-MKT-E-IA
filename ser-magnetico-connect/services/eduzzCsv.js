/**
 * Importação Eduzz (MVP) — análise pura, sem escrita em banco.
 * Preview impede concessão de licenças por status/curso desconhecido.
 * Depois, um fluxo administrativo verificado poderá aplicar o plano.
 */
const FIELDS = Object.freeze({
  id: ["id aluno","id do aluno","id_aluno","id"],
  name: ["nome do aluno","nome aluno","nome","aluno"],
  email: ["e-mail do aluno","email do aluno","e-mail","email"],
  course: ["curso","nome do curso","produto"],
  status: ["status","situacao","situação","status da matricula","status da matrícula"]
});
const EMAIL=/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
const MAP_STATUS=Object.freeze({
  ativo:"ativa",ativa:"ativa",active:"ativa",liberado:"ativa",
  inativo:"inativa",inativa:"inativa",
  cancelado:"cancelada",cancelada:"cancelada",
  bloqueado:"bloqueada",bloqueada:"bloqueada",
  suspenso:"suspensa",suspensa:"suspensa",
  pendente:"pendente",expirado:"expirada",expirada:"expirada"
});
function clean(s){return String(s??"").normalize("NFKC").trim();}
function norm(s){return clean(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ");}
function parseTable(text, delimiter){
  const rows=[];let row=[],field="",quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){
      if(c==='"'&&text[i+1]==='"'){field+='"';i++;}
      else if(c==='"'){quoted=false;}
      else field+=c;
    }else if(c==='"'&&field===""){quoted=true;}
    else if(c===delimiter){row.push(field);field="";}
    else if(c==="\r"||c==="\n"){
      if(c==="\r"&&text[i+1]==="\n")i++;
      row.push(field);field="";
      if(row.some(v=>v.trim()!==""))rows.push(row);
      row=[];
    }else field+=c;
  }
  if(quoted)throw new Error("CSV contém aspas não fechadas.");
  row.push(field);
  if(row.some(v=>v.trim()!==""))rows.push(row);
  return rows;
}
export function analisarCsvEduzz(csv, {mapaCursos={}}={}){
  if(typeof csv!=="string"||csv.length>2_000_000)throw new Error("CSV inválido ou acima de 2 MB.");
  if(!mapaCursos||typeof mapaCursos!=="object"||Array.isArray(mapaCursos))throw new Error("Mapa inválido.");
  const text=csv.replace(/^\uFEFF/,"");
  const header=text.split(/\r?\n/,1)[0]??"";
  const delimiter=(header.match(/;/g)||[]).length>(header.match(/,/g)||[]).length?";":",";
  const rows=parseTable(text,delimiter);
  if(rows.length<2)throw new Error("CSV sem registros.");
  if(rows.length>5001)throw new Error("CSV acima de 5000 linhas.");
  const headers=rows.shift().map(norm);
  const index={};
  for(const [key,variants] of Object.entries(FIELDS)){
    const found=headers.findIndex(v=>variants.map(norm).includes(v));
    if(found===-1)throw new Error("Coluna obrigatória ausente: "+key);
    index[key]=found;
  }
  if(new Set(Object.values(index)).size!==Object.keys(index).length)throw new Error("Cabeçalhos ambíguos.");
  const allowedProducts=new Set(["bio-humano","dam-rapido","bio-pet","espiritos-miasmas"]);
  const knownCourses=new Map();
  for(const [key,value] of Object.entries(mapaCursos)){
    if(!allowedProducts.has(value))throw new Error("Produto não permitido no mapeamento.");
    const normalized=norm(key);
    if(!normalized||knownCourses.has(normalized))throw new Error("Curso repetido no mapa.");
    knownCourses.set(normalized,value);
  }
  const entries=new Map(),errors=[],unknownCourses=new Set(),unknownStatuses=new Set();
  let duplicates=0;
  for(const [i,row] of rows.entries()){
    const line=i+2;
    if(row.length!==headers.length){errors.push({linha:line,motivo:"quantidade_de_colunas"});continue;}
    const id=clean(row[index.id]),name=clean(row[index.name]),
      email=norm(row[index.email]),course=clean(row[index.course]),
      statusOriginal=clean(row[index.status]);
    if(!/^[a-zA-Z0-9_-]{1,128}$/.test(id)||!name||name.length>180||
       !EMAIL.test(email)||email.length>254||!course||!statusOriginal){
      errors.push({linha:line,motivo:"campos_invalidos"});continue;
    }
    const produto=knownCourses.get(norm(course))??null;
    const situacao=MAP_STATUS[norm(statusOriginal)]??"desconhecida";
    if(!produto)unknownCourses.add(course);
    if(situacao==="desconhecida")unknownStatuses.add(statusOriginal);
    const entry={linha:line,alunoExternoId:id,nome:name,email,curso:course,produto,
      statusOrigem:statusOriginal,statusNormalizado:situacao,
      acao:produto&&situacao==="ativa"?"habilitar_apos_confirmacao":"nao_habilitar"};
    const key=id+"\u0000"+norm(course);
    if(entries.has(key)){
      duplicates++;
      const old=entries.get(key);
      if(old.conflito||old.email!==email||old.nome!==name||old.statusNormalizado!==situacao){
        if(!old.conflito)errors.push({linha:line,motivo:"duplicidade_conflitante"});
        // Uma matrícula conflitante nunca pode ser reabilitada por linhas posteriores.
        entries.set(key,{...old,acao:"nao_habilitar",conflito:true});
      }
    }else entries.set(key,entry);
  }
  const linhas=[...entries.values()];
  return {
    origem:"eduzz",modo:"somente_previa",totalLinhas:rows.length,
    unicas:linhas.length,duplicadas:duplicates,invalidas:errors.length,
    candidatas:linhas.filter(x=>x.acao==="habilitar_apos_confirmacao").length,
    semLiberacao:linhas.filter(x=>x.acao==="nao_habilitar").length,
    cursosSemMapa:[...unknownCourses].sort(),
    statusDesconhecidos:[...unknownStatuses].sort(),
    erros:errors,registros:linhas
  };
}
