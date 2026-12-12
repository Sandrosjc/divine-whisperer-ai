import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
const Body=z.object({text:z.string().trim().min(1).max(1800),voice:z.string().default("Kore"),style:z.enum(["calmo","animado","professor","chef","narrador"]).default("narrador")});
function wav(pcm:Uint8Array){const h=new ArrayBuffer(44);const v=new DataView(h);const put=(o:number,s:string)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};put(0,"RIFF");v.setUint32(4,36+pcm.length,true);put(8,"WAVE");put(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,24000,true);v.setUint32(28,48000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);put(36,"data");v.setUint32(40,pcm.length,true);return new Uint8Array([...new Uint8Array(h),...pcm]);}
export const Route=createFileRoute("/api/gerador/voz")({server:{handlers:{POST:async({request})=>{
 const p=Body.safeParse(await request.json().catch(()=>null));if(!p.success)return Response.json({error:"Texto inválido."},{status:400});
 const keys=Object.keys(process.env).filter(k=>/^GEMINI_API_\d+$/.test(k)).sort((a,b)=>Number(a.split("_").pop())-Number(b.split("_").pop())).map(k=>process.env[k]).filter((x):x is string=>!!x);
 if(!keys.length)return Response.json({error:"Nenhuma chave GEMINI_API_1..8 configurada."},{status:503});
 let last=0;
 for(const key of keys){try{
  const res=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key="+encodeURIComponent(key),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{parts:[{text:`Fale em português brasileiro, estilo ${p.data.style}. Texto: ${p.data.text}`}]}],generationConfig:{responseModalities:["AUDIO"],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:p.data.voice}}}}}),signal:AbortSignal.timeout(45000)});
  if(!res.ok){last=res.status;if(res.status===429||res.status===401||res.status===403)continue;continue;}
  const j=await res.json() as any;const encoded=j.candidates?.[0]?.content?.parts?.find((x:any)=>x.inlineData?.data)?.inlineData?.data;
  if(!encoded)throw new Error("Gemini não retornou áudio PCM.");const binary=atob(encoded);const pcm=Uint8Array.from(binary,c=>c.charCodeAt(0));const output=wav(pcm);
  return new Response(output,{headers:{"Content-Type":"audio/wav","Content-Disposition":'attachment; filename="cena.wav"',"Cache-Control":"no-store"}});
 }catch(e){console.error("[gerador/voz]",e);}}
 return Response.json({error:last===429?"Cota de voz esgotada. Continue mais tarde.":"Não foi possível gerar a voz com as chaves Gemini disponíveis.",quota:last===429},{status:last===429?429:502});
}}}});
