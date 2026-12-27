/**
 * Core de consulta DAM transportado para homologação sem mudança de contrato.
 * Fonte: ser-magnetico-mcp-dam-piloto/services/mcpDam.js.
 */
const API_URL=process.env.SER_MAGNETICO_DAM_API_URL||
"https://novas-ias-ser-magnetico.vercel.app/api/rastreio";
const CAMPOS=["cartas","areasSistemicas","areasDeAtuacao","desativacoes","ativacoes"];
export async function consultarDAM(entrada,{fetchImpl=fetch}={}) {
 if(!entrada||typeof entrada!=="object"||Array.isArray(entrada))throw Error("Entrada inválida");
 if(Object.keys(entrada).some(k=>!CAMPOS.includes(k)))throw Error("Campo inválido");
 const dados={};
 for(const k of CAMPOS){
  let v=entrada[k]??[];
  if(!Array.isArray(v)||v.length>300||v.some(n=>!Number.isSafeInteger(n)||n<1||n>9999))throw Error("Códigos inválidos");
  dados[k]=[...new Set(v)].sort((a,b)=>a-b);
 }
 if(!Object.values(dados).some(v=>v.length))throw Error("Rastreio vazio");
 const url=new URL(API_URL);
 if(url.protocol!=="https:"||url.username||url.password||url.hash)throw Error("API inválida");
 const response=await fetchImpl(url.href,{
  method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},
  body:JSON.stringify({curso:"dam",dados}),signal:AbortSignal.timeout(25000)
 });
 if(!response.ok)throw Error("Falha na consulta");
 const corpo=await response.json();
 if(!corpo||corpo.success!==true||!["dam","DAM"].includes(corpo.curso)||
 !Array.isArray(corpo.resultado)||!corpo.resultado.every(s=>typeof s==="string"))throw Error("Resposta oficial inválida");
 return corpo;
}
