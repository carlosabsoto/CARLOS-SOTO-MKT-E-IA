/**
 * Ponte DAM -> API existente. O backend é a fonte única do conteúdo oficial.
 * Nenhum significado de carta/código é gerado pelo MCP.
 */
const API_URL = "https://novas-ias-ser-magnetico.vercel.app/api/rastreio";
const LIMITES = Object.freeze({
  cartas: 33,
  areasSistemicas: 4,
  areasDeAtuacao: 13,
  desativacoes: 63,
  ativacoes: 32
});

function listaNumerica(v, nome, max, min=1) {
  if (!Array.isArray(v) || v.length > 100) throw new Error(`${nome}: lista inválida.`);
  for (const n of v) {
    if (!Number.isInteger(n) || n < min || n > max)
      throw new Error(`${nome}: número fora do intervalo permitido (${min} a ${max}).`);
  }
  return [...new Set(v)].sort((a,b)=>a-b);
}

export function prepararRastreioDAM(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Rastreio DAM inválido.");
  const names = Object.keys(LIMITES);
  if (Object.keys(input).some(k=>!names.includes(k) && k !== "texto")) throw new Error("Campo do rastreio não permitido.");
  if (input.texto !== undefined) {
    if (typeof input.texto !== "string" || input.texto.trim().length < 5 || input.texto.length > 4000)
      throw new Error("Texto DAM inválido.");
    if (names.some(name=>Array.isArray(input[name]) && input[name].length))
      throw new Error("Informe texto livre OU listas estruturadas, não ambos.");
    return {curso:"dam",texto:input.texto.trim()};
  }
  const dados = {};
  for (const [name,max] of Object.entries(LIMITES)) dados[name] = listaNumerica(input[name] ?? [], name, max, name === "cartas" ? 0 : 1);
  if (!names.some(name=>dados[name].length)) throw new Error("Informe ao menos um número do rastreio.");
  return {curso:"dam", dados};
}

export async function executarRastreioDAM(input, {
  fetchImpl=fetch,
  url=process.env.SER_MAGNETICO_DAM_API_URL || API_URL
}={}) {
  const payload=prepararRastreioDAM(input);
  const dest=new URL(url);
  if (dest.protocol!=="https:" || dest.username || dest.password ||
    dest.search || dest.hash) throw new Error("URL de API DAM inválida.");
  const resp=await fetchImpl(dest,{
    method:"POST",
    headers:{"Content-Type":"application/json",Accept:"application/json"},
    body:JSON.stringify(payload),
    signal:AbortSignal.timeout(25000)
  });
  if(!resp.ok) throw new Error(`API DAM indisponível (HTTP ${resp.status}).`);
  const data=await resp.json();
  if(typeof data?.success!=="boolean" || data.curso!=="dam" ||
      !Array.isArray(data.resultado) || !data.resultado.every(x=>typeof x==="string"))
    throw new Error("Formato inesperado da API DAM.");
  return {success:data.success,curso:"dam",resultado:data.resultado,
    erro:data.success?null:String(data.erro||"Conteúdo não localizado."),retry:Boolean(data.retry)};
}
