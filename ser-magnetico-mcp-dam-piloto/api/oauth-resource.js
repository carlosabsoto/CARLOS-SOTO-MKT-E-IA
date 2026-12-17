import {configDiscovery,metadataOAuth} from "../services/oauthGate.js";
export default function handler(req,res){
  res.setHeader("Cache-Control","no-store");
  if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).end();}
  try{return res.status(200).json(metadataOAuth(configDiscovery()));}
  catch{return res.status(503).json({error:"Descoberta OAuth DAM indisponível."});}
}
