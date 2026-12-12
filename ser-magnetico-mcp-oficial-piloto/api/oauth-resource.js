import { configuracaoDescobertaOAuth, metadataRecurso } from "../services/oauthGate.js";

export default function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  if(req.method!=="GET"){
    res.setHeader("Allow","GET");
    return res.status(405).end();
  }
  try {
    const cfg=configuracaoDescobertaOAuth();
    return res.status(200).json(metadataRecurso(cfg));
  } catch {
    return res.status(503).json({error:"OAuth ainda não configurado."});
  }
}
