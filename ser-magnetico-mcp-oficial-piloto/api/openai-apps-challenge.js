// OpenAI domain-ownership challenge. Public verification token, not a credential.
// This endpoint does not require OAuth and exposes no course content.
export const OPENAI_APPS_CHALLENGE = "00WzsDA53FpFz9XkNV5Wv3SQDb8ILnWr2mbadyHvGyY";

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).end();
  }
  return res.status(200).end(OPENAI_APPS_CHALLENGE);
}
