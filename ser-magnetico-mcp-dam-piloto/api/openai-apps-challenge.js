// Token público de verificação do domínio DAM fornecido pelo portal OpenAI.
// Exclusivo do projeto DAM; nenhum segredo OAuth é exposto aqui.
export default function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).end();
  }
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).send("D73NKu4raSKdPWjhabcia0FHJxwFJRgjT4uEeBFTkck");
}
