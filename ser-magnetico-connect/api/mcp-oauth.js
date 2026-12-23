/**
 * Endpoint diagnóstico de homologação. NEGAR por padrão.
 * Não anunciar uma experiência MCP completa até o servidor de
 * autorização, vínculo de recurso e licenciamento operarem E2E.
 */
export default function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 if(req.method!=="POST") {res.setHeader("Allow","POST");return res.status(405).json({error:"method_not_allowed"});}
 return res.status(503).json({error:"connect_not_activated",message:"Homologação OAuth ainda não liberada."});
}
