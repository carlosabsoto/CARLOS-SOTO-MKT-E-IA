/**
 * Núcleo de consulta DAM: nenhuma descrição é gerada ou inventada localmente.
 * Usa a API de conteúdo oficial existente, sem alterar o Bio Humano.
 */
const API_URL = process.env.SER_MAGNETICO_DAM_API_URL ||
  "https://novas-ias-ser-magnetico.vercel.app/api/rastreio";

export const CAMPOS_DAM = Object.freeze([
  "cartas", "areasSistemicas", "areasDeAtuacao", "desativacoes", "ativacoes"
]);

function validarLista(valor, campo) {
  if (!Array.isArray(valor) || valor.length > 300) {
    throw new Error(`${campo}: informe uma lista com até 300 números.`);
  }
  if (valor.some(n => !Number.isSafeInteger(n) || n < 1 || n > 9999)) {
    throw new Error(`${campo}: os códigos devem ser números inteiros positivos.`);
  }
  return [...new Set(valor)].sort((a, b) => a - b);
}

export function prepararRastreioDam(entrada) {
  if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) {
    throw new Error("O rastreio DAM precisa ser um objeto.");
  }
  for (const campo of Object.keys(entrada)) {
    if (!CAMPOS_DAM.includes(campo)) throw new Error(`Campo DAM desconhecido: ${campo}.`);
  }
  const dados = {};
  for (const campo of CAMPOS_DAM) {
    dados[campo] = validarLista(entrada[campo] ?? [], campo);
  }
  if (!Object.values(dados).some(v => v.length > 0)) {
    throw new Error("Informe ao menos um código do rastreio DAM.");
  }
  return { curso: "dam", dados };
}

export async function consultarRastreioDam(entrada, {
  fetchImpl = fetch,
  url = API_URL
} = {}) {
  const payload = prepararRastreioDam(entrada);
  const destino = new URL(url);
  if (destino.protocol !== "https:" || destino.username || destino.password) {
    throw new Error("API DAM deve usar HTTPS e não conter credenciais na URL.");
  }
  const resposta = await fetchImpl(destino.toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(25000)
  });
  if (!resposta.ok) throw new Error(`Consulta DAM indisponível (HTTP ${resposta.status}).`);
  const corpo = await resposta.json();
  // Contrato real confirmado: resultado é um array ordenado de strings.
  // Um item de conteúdo pode vir repartido em blocos de 4000 caracteres.
  if (!corpo || typeof corpo !== "object" || corpo.success !== true ||
      !["dam", "DAM"].includes(corpo.curso) || !Array.isArray(corpo.resultado) ||
      !corpo.resultado.every(parte => typeof parte === "string")) {
    throw new Error("O agregador DAM não confirmou um resultado oficial válido.");
  }
  return corpo;
}

/** Reconstitui fielmente segmentos consecutivos sem inserir texto entre cortes. */
export function formatarBlocosDam(resultado) {
  if (!Array.isArray(resultado) || !resultado.every(x => typeof x === "string")) {
    throw new Error("Segmentos DAM inválidos.");
  }
  return resultado.join("");
}
