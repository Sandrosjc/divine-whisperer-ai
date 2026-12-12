import { createFileRoute } from "@tanstack/react-router";
import { poolComplete } from "@/lib/provider-pool.server";
import { z } from "zod";

const Body = z.object({ prompt:z.string().trim().min(10).max(12000), duration:z.number().int().min(30).max(300) });
const Schema = z.object({ titulo:z.string(), cenas:z.array(z.object({ narracao:z.string(), descricao_visual:z.string(), duracao_seg:z.number().positive(), legenda:z.string() })).min(1) });
export const Route = createFileRoute("/api/public/gerador/roteiro")({ server:{ handlers:{ POST:async({request})=>{
 const input=Body.safeParse(await request.json().catch(()=>null)); if(!input.success)return Response.json({error:"Informe um prompt e duração entre 30 e 300 segundos."},{status:400});
 const {prompt,duration}=input.data;
 const instruction=`Crie um roteiro audiovisual em português brasileiro, obedecendo fielmente ao pedido. Retorne SOMENTE JSON válido no formato {"titulo":"...","cenas":[{"narracao":"...","descricao_visual":"...","duracao_seg":10,"legenda":"..."}]}. Duração total EXATA: ${duration} segundos. Narração aproximada de 2,5 palavras por segundo. Divida em cenas curtas, com descrições visuais concretas. Não acrescente temas que não foram pedidos. Pedido: ${prompt}`;
 for(let attempt=0;attempt<4;attempt++){
  const result=await poolComplete([{role:"user",content:instruction+(attempt?" Refaça: JSON válido, sem markdown.":"")}],6000,16000);
  if(!result)continue;
  try{
   const raw=result.text.replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"");
   const parsed=Schema.parse(JSON.parse(raw));
   const sum=parsed.cenas.reduce((n,c)=>n+c.duracao_seg,0);
   if(Math.abs(sum-duration)>Math.max(1,duration*.01)) {
    const factor=duration/sum; parsed.cenas=parsed.cenas.map(c=>({...c,duracao_seg:Number((c.duracao_seg*factor).toFixed(2))}));
   }
   return Response.json({...parsed,provider:result.provider},{headers:{"Cache-Control":"no-store"}});
  }catch(e){console.warn("[gerador/roteiro] resposta inválida",attempt,e);}
 }
 return Response.json({error:"Os provedores não retornaram um roteiro JSON válido. Tente novamente."},{status:502});
}}}});
