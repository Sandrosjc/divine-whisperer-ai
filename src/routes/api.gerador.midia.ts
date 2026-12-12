import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
const Body=z.object({query:z.string().trim().min(2).max(300),orientation:z.enum(["vertical","horizontal"]).default("vertical")});
export const Route=createFileRoute("/api/gerador/midia")({server:{handlers:{POST:async({request})=>{
 const p=Body.safeParse(await request.json().catch(()=>null));if(!p.success)return Response.json({error:"Descrição visual inválida."},{status:400});
 const key=process.env.PIXABAY_API_KEY;if(!key)return Response.json({error:"PIXABAY_API_KEY não configurada."},{status:503});
 const url=new URL("https://pixabay.com/api/");url.searchParams.set("key",key);url.searchParams.set("q",p.data.query);url.searchParams.set("image_type","photo");url.searchParams.set("orientation",p.data.orientation==="vertical"?"vertical":"horizontal");url.searchParams.set("safesearch","true");url.searchParams.set("per_page","12");
 try{const res=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!res.ok)throw new Error("Pixabay HTTP "+res.status);const j=await res.json() as any;const hits=(j.hits??[]).map((h:any)=>({id:h.id,url:h.largeImageURL??h.webformatURL,preview:h.previewURL,tags:h.tags}));if(!hits.length)return Response.json({error:"Nenhuma imagem encontrada no Pixabay."},{status:404});return Response.json({items:hits},{headers:{"Cache-Control":"no-store"}});}catch(e){console.error("[gerador/midia] Pixabay:",e);return Response.json({error:e instanceof Error?e.message:"Falha real na busca de mídia."},{status:502});}
}}}});
