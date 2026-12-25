import {checarPreparacaoHml} from "../services/readiness.js";
export default function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 if(req.method!=="GET")return res.status(405).json({error:"method_not_allowed"});
 return res.status(200).json(checarPreparacaoHml(process.env));
}
