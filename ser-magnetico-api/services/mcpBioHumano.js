/**
 * Ponte de leitura entre MCP e o endpoint agregado existente.
 * A API legada não é modificada. Nenhum conteúdo técnico é inventado aqui.
 */
const API_URL = process.env.SER_MAGNETICO_API_URL || "https://novas-ias-ser-magnetico.vercel.app/api/rastreio";

function numerosValidos(values, minimo, maximo, nome) {
  if (!Array.isArray(values) || values.length > 300) {
    throw new Error(`${nome}: informe uma lista com até 300 números.`);
  }
  for (const value of values) {
    if (!Number.isInteger(value) || value < minimo || value > maximo) {
      throw new Error(`${nome}: valor inválido ${String(value)} (permitido: ${minimo}–${maximo}).`);
    }
  }
  return [...new Set(values)].sort((a, b) => a - b);
}

export function prepararRastreioBioHumano(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Os dados do rastreio devem ser um objeto.");
  }

  const permitidos = new Set([
    "paresEmocionais", "reservatorios", "rastreioGeral",
    "sistemas", "paresSistema", "protocolos"
  ]);
  for (const campo of Object.keys(input)) {
    if (!permitidos.has(campo)) throw new Error(`Campo não permitido: ${campo}.`);
  }

  const paresSistema = input.paresSistema ?? [];
  if (!Array.isArray(paresSistema) || paresSistema.length > 300) {
    throw new Error("paresSistema: informe até 300 pares.");
  }

  const pares = [];
  const vistos = new Set();
  for (const entrada of paresSistema) {
    if (!entrada || typeof entrada !== "object" || Array.isArray(entrada) ||
        Object.keys(entrada).some(k => k !== "sistema" && k !== "par")) {
      throw new Error("Cada par deve conter apenas sistema e par.");
    }
    const { sistema, par } = entrada;
    if (!Number.isInteger(sistema) || sistema < 1 || sistema > 31) {
      throw new Error(`paresSistema: sistema inválido ${String(sistema)} (1–31).`);
    }
    // Os limites dos pares por sistema dependem do catálogo oficial.
    if (!Number.isInteger(par) || par < 1 || par > 9999) {
      throw new Error(`paresSistema: par deve ser inteiro positivo válido (até 9999).`);
    }
    const chave = `${sistema}:${par}`;
    if (!vistos.has(chave)) {
      vistos.add(chave);
      pares.push({ sistema, par });
    }
  }
  pares.sort((a, b) => a.sistema - b.sistema || a.par - b.par);
  const sistemas = numerosValidos(input.sistemas ?? [], 1, 31, "sistemas");

  return {
    curso: "bio-humano",
    dados: {
      paresEmocionais: numerosValidos(input.paresEmocionais ?? [], 1, 95, "paresEmocionais"),
      reservatorios: numerosValidos(input.reservatorios ?? [], 1, 37, "reservatorios"),
      rastreioGeral: numerosValidos(input.rastreioGeral ?? [], 1, 286, "rastreioGeral"),
      sistemas: [...new Set([...sistemas, ...pares.map(x => x.sistema)])].sort((a, b) => a - b),
      paresSistema: pares,
      protocolos: numerosValidos(input.protocolos ?? [], 1, 19, "protocolos")
    }
  };
}

export async function executarRastreioBioHumano(input, { fetchImpl = fetch, url = API_URL } = {}) {
  const payload = prepararRastreioBioHumano(input);
  const destino = new URL(url);
  if (destino.protocol !== "https:" || destino.username || destino.password) {
    throw new Error("URL da API precisa usar HTTPS sem credenciais na URL.");
  }

  const response = await fetchImpl(destino, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(25000)
  });
  if (!response.ok) throw new Error(`Falha na API Bio Humano (HTTP ${response.status}).`);
  const data = await response.json();
  if (typeof data?.success !== "boolean" ||
      data.curso !== "bio-humano" ||
      !Array.isArray(data.resultado) ||
      !data.resultado.every(x => typeof x === "string")) {
    throw new Error("Resposta da API fora do contrato esperado.");
  }

  return {
    success: data.success,
    curso: data.curso,
    resultado: data.resultado,
    erro: data.success ? null : String(data.erro || "Nenhum conteúdo disponível."),
    retry: Boolean(data.retry)
  };
}
