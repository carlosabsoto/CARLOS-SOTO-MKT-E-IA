const API_URL=process.env.SER_MAGNETICO_ESPIRITOS_API_URL||"https://novas-ias-ser-magnetico.vercel.app/api/rastreio";
const CAMPOS=["portais","pactos","espiritos","energias","associacoes","miasmas","mantras"];
export function prepararEspiritos(input){
 if(!input||typeof input!=="object"||Array.isArray(input))throw new Error("Rastreio inválido.");
 for(const key of Object.keys(input))if(!CAMPOS.includes(key))throw new Error("Categoria desconhecida: "+key);
 const dados={};
 for(const campo of CAMPOS){
  const lista=input[campo]??[];
  if(!Array.isArray(lista)||lista.length>300||lista.some(n=>!Number.isSafeInteger(n)||n<1||n>9999))throw new Error(campo+": lista inválida.");
  dados[campo]=[...new Set(lista)].sort((a,b)=>a-b);
 }
 if(!Object.values(dados).some(a=>a.length))throw new Error("Informe ao menos um código.");
 return {curso:"espiritos-miasmas",dados};
}
export async function consultarEspiritos(input,{fetchImpl=fetch,url=API_URL}={}){
 const payload=prepararEspiritos(input),uri=new URL(url);
 if(uri.protocol!=="https:"||uri.username||uri.password||uri.hash)throw new Error("API de conteúdo inválida.");
 const response=await fetchImpl(uri.toString(),{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(25000)});
 if(!response.ok)throw new Error("API indisponível: "+response.status);
 const obj=await response.json();
 if(!obj||obj.success!==true||obj.curso!=="espiritos-miasmas"||!Array.isArray(obj.resultado)||!obj.resultado.every(x=>typeof x==="string"))throw new Error("Retorno oficial inválido.");
 return obj;
}
