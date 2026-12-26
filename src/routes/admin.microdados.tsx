import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { UploadCloud, FileArchive, CheckCircle2, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/admin/microdados")({
  head: () => ({ meta: [{ title: "Enviar microdados ENEM | Chequetto" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: MicrodadosUpload,
});
type UploadPart = { PartNumber:number; ETag:string };
type FileState = { name:string; progress:number; status:string };
const PART_SIZE=16*1024*1024;
type UploadStage = "initiate" | "part" | "put-r2" | "complete";
class UploadError extends Error {
  stage: UploadStage;
  hostname: string;
  constructor(stage: UploadStage, hostname: string, message: string) {
    super(message); this.stage=stage; this.hostname=hostname;
  }
}
async function api(payload:Record<string,unknown>, stage:UploadStage) {
  const url="/api/r2/multipart";
  let response: Response;
  try {
    response=await fetch(url,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
  } catch(error) {
    throw new UploadError(stage,new URL(url,window.location.origin).hostname,error instanceof Error?error.message:"Failed to fetch");
  }
  const data=await response.json().catch(()=>({}));
  if(!response.ok) {
    const detail=data.detail||data.error||"";
    throw new UploadError(stage,new URL(url,window.location.origin).hostname,"HTTP "+response.status+(detail?": "+detail:""));
  }
  return data;
}
function MicrodadosUpload(){
 const input=useRef<HTMLInputElement>(null);
 const [files,setFiles]=useState<FileState[]>([]);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 async function send(){
  const selected=Array.from(input.current?.files||[]);
  if(!selected.length||busy)return;
  setBusy(true);setMessage("");
  const states=selected.map(f=>({name:f.name,progress:0,status:"Na fila"}));
  setFiles(states);
  try{
   for(let index=0;index<selected.length;index++){
    const file=selected[index];
    const update=(progress:number,status:string)=>setFiles(old=>old.map((item,i)=>i===index?{...item,progress,status}:item));
    update(0,"Iniciando envio no servidor");
    const init=await api({action:"initiate",name:file.name,size:file.size,type:file.type},"initiate");
    const parts:UploadPart[]=[];
    const count=Math.ceil(file.size/PART_SIZE);
    try{
     for(let part=1;part<=count;part++){
      const start=(part-1)*PART_SIZE,end=Math.min(start+PART_SIZE,file.size);
      update(Math.round((part-1)/count*100),"Assinando parte "+part+" de "+count);
      const signed=await api({action:"part",key:init.key,uploadId:init.uploadId,partNumber:part},"part");
      update(Math.round((part-1)/count*100),"Enviando parte "+part+" de "+count+" para o R2");
      let response: Response;
      try { response=await fetch(signed.url,{method:"PUT",body:file.slice(start,end)}); }
      catch(error) { throw new UploadError("put-r2",new URL(signed.url).hostname,error instanceof Error?error.message:"Failed to fetch"); }
      if(!response.ok)throw new UploadError("put-r2",new URL(signed.url).hostname,"HTTP "+response.status+": Falha ao enviar parte "+part+". Verifique a regra CORS do bucket R2.");
      const etag=response.headers.get("ETag");
      if(!etag)throw new Error("O R2 não devolveu ETag. Configure ExposeHeaders: ETag na regra CORS do bucket.");
      parts.push({PartNumber:part,ETag:etag});
      update(Math.round(end/file.size*100),"Enviando parte "+part+" de "+count);
     }
     update(99,"Finalizando envio");
     await api({action:"complete",key:init.key,uploadId:init.uploadId,parts},"complete");
     update(100,"Concluído no R2");
    }catch(error){
     await api({action:"abort",key:init.key,uploadId:init.uploadId}).catch(()=>{});
     throw error;
    }
   }
   setMessage("Todos os arquivos selecionados foram enviados ao bucket privado chequetto-storage.");
  }catch(error){
   if(error instanceof UploadError) setMessage("Falha na etapa "+error.stage+" | destino: "+error.hostname+" | erro: "+error.message);
   else setMessage("Envio interrompido: "+(error instanceof Error?error.message:"erro desconhecido"));
  }
  finally{setBusy(false);}
 }
 return <section className="mx-auto max-w-3xl space-y-6">
  <div><p className="text-sm text-muted-foreground">Chequetto · Administração</p><h1 className="mt-1 text-3xl font-semibold">Enviar microdados do ENEM</h1><p className="mt-2 text-sm text-muted-foreground">Envio direto e privado para o Cloudflare R2, em blocos de 16 MB. Você pode selecionar vários arquivos.</p></div>
  <div className="rounded-2xl border bg-card p-5 space-y-4">
   <div className="flex items-center gap-3"><FileArchive className="text-primary"/><div><p className="font-medium">Arquivos do computador</p><p className="text-xs text-muted-foreground">CSV, ZIP ou outros arquivos de microdados.</p></div></div>
   <input ref={input} type="file" multiple disabled={busy} className="block w-full text-sm file:mr-3 file:rounded-lg file:border file:bg-muted file:px-3 file:py-2"/>
   <button onClick={send} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"><UploadCloud size={18}/>{busy?"Enviando…":"Enviar arquivos ao R2"}</button>
  </div>
  {files.length>0&&<div className="rounded-2xl border bg-card p-5 space-y-4"><h2 className="font-semibold">Progresso do envio</h2>{files.map((f,i)=><div key={f.name+"-"+i} className="space-y-1"><div className="flex justify-between gap-3 text-sm"><span className="truncate">{f.name}</span><span className="shrink-0 tabular-nums">{f.progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{width:f.progress+"%"}}/></div><p className="text-xs text-muted-foreground">{f.status}</p></div>)}</div>}
  {message&&<div role="status" className="rounded-xl border p-4 text-sm flex gap-2 items-start">{message.startsWith("Todos")?<CheckCircle2 className="shrink-0 text-green-600"/>:<AlertCircle className="shrink-0 text-destructive"/>}{message}</div>}
  <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 text-sm space-y-2"><p className="font-semibold">Configuração necessária uma única vez no R2</p><p>Em Configurações do bucket → CORS, adicione esta regra para permitir que o navegador envie as partes e leia o ETag:</p><pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify([{AllowedOrigins:["https://www.chequetto.online","https://chequetto.online"],AllowedMethods:["PUT"],AllowedHeaders:["*"],ExposeHeaders:["ETag"],MaxAgeSeconds:3600}],null,2)}</pre><p className="text-xs text-muted-foreground">Mantenha o bucket privado. Não habilite URL pública.</p></div>
 </section>;
}
