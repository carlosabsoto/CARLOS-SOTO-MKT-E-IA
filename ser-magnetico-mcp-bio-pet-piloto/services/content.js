const API_URL = process.env.SER_MAGNETICO_PET_API_URL || "https://novas-ias-ser-magnetico.vercel.app/api/rastreio";
function numbers(a,name,max=9999) {
 if(!Array.isArray(a)||a.length>300||a.some(n=>!Number.isSafeInteger(n)||n<1||n>max)) throw new Error(name+": informe até 300 inteiros positivos válidos.");
 return [...new Set(a)].sort((x,y)=>x-y);
}
export function prepararBioPet(input){
 if(!input||typeof input!=="object"||Array.isArray(input)) throw new Error("Rastreio inválido.");
 const campos=["paresEmocionais","reservatorios","rastreioGeral","sistemas","paresSistema"];
 for(const key of Object.keys(input)) if(!campos.includes(key)) throw new Error("Campo desconhecido: "+key);
 const pares=input.paresSistema??[];
 if(!Array.isArray(pares)||pares.length>300) throw new Error("paresSistema: máximo de 300 entradas.");
 const normalized=pares.map(p=>{
  if(!p||typeof p!=="object"||Array.isArray(p)||Object.keys(p).some(k=>!["sistema","par"].includes(k))||!Number.isSafeInteger(p.sistema)||p.sistema<1||p.sistema>9999||!Number.isSafeInteger(p.par)||p.par<1||p.par>9999)throw new Error("Par de sistema inválido.");
  return {sistema:p.sistema,par:p.par};
 });
 const unique=[...new Map(normalized.map(p=>[p.sistema+":"+p.par,p])).values()].sort((a,b)=>a.sistema-b.sistema||a.par-b.par);
 const dados={paresEmocionais:numbers(input.paresEmocionais??[],"paresEmocionais"),reservatorios:numbers(input.reservatorios??[],"reservatorios"),rastreioGeral:numbers(input.rastreioGeral??[],"rastreioGeral"),sistemas:numbers([...(input.sistemas??[]),...unique.map(p=>p.sistema)],"sistemas"),paresSistema:unique};
 if(!Object.values(dados).some(a=>a.length))throw new Error("Informe ao menos um código.");
 return {curso:"bio-animal",dados};
}
export async function consultarBioPet(input,{fetchImpl=fetch,url=API_URL}={}){
 const payload=prepararBioPet(input),uri=new URL(url);
 if(uri.protocol!=="https:"||uri.username||uri.password||uri.hash)throw new Error("API de conteúdo inválida.");
 const response=await fetchImpl(uri.toString(),{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(25000)});
 if(!response.ok)throw new Error("API indisponível: "+response.status);
 const obj=await response.json();
 if(!obj||obj.success!==true||obj.curso!=="bio-animal"||!Array.isArray(obj.resultado)||!obj.resultado.every(x=>typeof x==="string"))throw new Error("Retorno oficial inválido.");
 return obj;
}
