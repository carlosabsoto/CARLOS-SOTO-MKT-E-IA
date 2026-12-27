const BASE_URL =
  "https://raw.githubusercontent.com/Carlos-Soto-MKT/IAs-Ser-Magnetico/main/";

export async function fetchFromGitHub(path) {

  const url = BASE_URL + path;

  console.log("🔎 BUSCANDO:", url);

  const response = await fetch(url);

  console.log("📡 STATUS:", response.status);

  if (!response.ok) {
    console.log("❌ ERRO AO BUSCAR:", url);
    return "";
  }

  const buffer = await response.arrayBuffer();
  const texto = new TextDecoder("utf-8").decode(buffer);

  console.log("📄 TAMANHO:", texto.length);

  return texto;
}

/**
 * Consulta estrita ao catálogo: apenas HTTP 404 significa item inexistente.
 * 5xx/429/403/erros de rede NÃO significam ausência de material.
 * Mantém fetchFromGitHub por compatibilidade com outros endpoints.
 */
export async function consultarItemCatalogoGitHub(path, { fetchImpl = fetch } = {}) {
  const response = await fetchImpl(BASE_URL + path);
  if (response.status === 404) return { encontrado: false, conteudo: "" };
  if (!response.ok) throw new Error("catalogo_indisponivel");
  const texto = new TextDecoder("utf-8").decode(await response.arrayBuffer());
  if (!texto.trim()) return { encontrado: false, conteudo: "" };
  return { encontrado: true, conteudo: texto };
}
