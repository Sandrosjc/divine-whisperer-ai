import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { UploadCloud, FileArchive, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/admin/microdados")({
  head: () => ({ meta: [{ title: "Enviar microdados ENEM | Chequetto" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: MicrodadosUpload,
});
type UploadPart = { PartNumber:number; ETag:string };
type FileState = { name:string; progress:number; status:string };
type UploadStage = "initiate" | "part" | "put-r2" | "list-parts" | "complete" | "abort" | "list";
type R2Object = { key: string; size: number; lastModified: string };
type SavedUpload = { key:string; uploadId:string; name:string; size:number; lastModified:number; partSize:number };
class UploadError extends Error {
  stage: UploadStage;
  hostname: string;
  constructor(stage: UploadStage, hostname: string, message: string) {
    super(message); this.stage=stage; this.hostname=hostname;
  }
}
const PART_SIZE=16*1024*1024;
const formatBytes=(bytes:number)=>bytes>=1024**3?(bytes/1024**3).toFixed(2)+" GB":(bytes/1024**2).toFixed(2)+" MB";
const storageKey=(file:File)=>"chequetto:r2-multipart:v1:"+encodeURIComponent(file.name)+":"+file.size+":"+file.lastModified;
async function api(payload:Record<string,unknown>, stage:UploadStage) {
  const url="/api/r2/multipart";
  let response: Response;
  try {
    response=await fetch(url,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
  } catch(error) {
    throw new UploadError(stage,new URL(url,window.location.origin).hostname,error instanceof Error?error.message:"Falha de conexão");
  }
  const data=await response.json().catch(()=>({}));
  if(!response.ok) {
    const detail=data.detail||data.error||"";
    throw new UploadError(stage,new URL(url,window.location.origin).hostname,"HTTP "+response.status+(detail?": "+detail:""));
  }
  return data;
}
function readSaved(file:File):SavedUpload|null {
  try {
    const raw=localStorage.getItem(storageKey(file));
    if(!raw)return null;
    const value=JSON.parse(raw) as SavedUpload;
    return value.name===file.name&&value.size===file.size&&value.lastModified===file.lastModified?value:null;
  } catch { return null; }
}
function saveUpload(file:File,value:SavedUpload) {
  try { localStorage.setItem(storageKey(file),JSON.stringify(value)); }
  catch { throw new Error("Não foi possível salvar o progresso neste navegador. Libere espaço no armazenamento e tente novamente."); }
}
function clearSaved(file:File) {
  try { localStorage.removeItem(storageKey(file)); } catch { /* armazenamento indisponível */ }
}
function MicrodadosUpload(){
 const input=useRef<HTMLInputElement>(null);
 const [files,setFiles]=useState<FileState[]>([]);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [savedUploads,setSavedUploads]=useState<Array<{file:File;saved:SavedUpload}>>([]);
 const [wrongHost,setWrongHost]=useState(false);
 const [r2Objects,setR2Objects]=useState<R2Object[]>([]);
 const [r2Location,setR2Location]=useState<{bucket:string;endpointHost:string}|null>(null);
 const [checkingR2,setCheckingR2]=useState(false);
 useEffect(()=>setWrongHost(window.location.hostname==="chequetto.online"),[]);
 async function checkR2(){
  if(busy||checkingR2)return;
  setCheckingR2(true);
  setMessage("");
  try{
   const result=await api({action:"list"},"list");
   setR2Location({bucket:String(result.bucket),endpointHost:String(result.endpointHost)});
   setR2Objects(Array.isArray(result.objects)?result.objects as R2Object[]:[]);
  }catch(error){
   setMessage("Não foi possível consultar os arquivos no R2: "+(error instanceof Error?error.message:"erro desconhecido"));
  }finally{setCheckingR2(false);}
 }
 async function discardSaved(file:File,saved:SavedUpload){
  if(busy)return;
  setBusy(true);
  try{
   await api({action:"abort",key:saved.key,uploadId:saved.uploadId},"abort");
   clearSaved(file);
   setSavedUploads(old=>old.filter(item=>storageKey(item.file)!==storageKey(file)));
   setMessage("Envio salvo descartado e registro removido deste navegador.");
  }catch(error){
   setMessage("Não foi possível descartar o envio no R2: "+(error instanceof Error?error.message:"erro desconhecido"));
  }finally{setBusy(false);}
 }
 async function send(){
  const selected=Array.from(input.current?.files||[]);
  if(!selected.length||busy)return;
  if(window.location.hostname==="chequetto.online"){
   setMessage("Acesse o endereço oficial com www antes de iniciar o envio.");
   return;
  }
  setBusy(true);setMessage("");
  setFiles(selected.map(f=>({name:f.name,progress:0,status:readSaved(f)?"Envio interrompido encontrado; preparando retomada":"Na fila"})));
  let actualBucket="",actualEndpointHost="";
  try{
   for(let index=0;index<selected.length;index++){
    const file=selected[index];
    if (!file) continue;
    const update=(progress:number,status:string)=>setFiles(old=>old.map((item,i)=>i===index?{...item,progress,status}:item));
    const count=Math.ceil(file.size/PART_SIZE);
    let saved=readSaved(file);
    let completed:UploadPart[]=[];
    if(saved){
      update(0,"Conferindo no R2 as partes já recebidas");
      try{
        const listed=await api({action:"list-parts",key:saved.key,uploadId:saved.uploadId},"list-parts");
        completed=Array.isArray(listed.parts)?listed.parts as UploadPart[]:[];
      }catch(error){
        if(error instanceof UploadError&&/NoSuchUpload|NoSuchKey/i.test(error.message)){
          clearSaved(file);saved=null;
        }else throw error;
      }
    }
    if(!saved){
      update(0,"Iniciando novo envio no R2");
      const init=await api({action:"initiate",name:file.name,size:file.size,type:file.type},"initiate");
      saved={key:init.key,uploadId:init.uploadId,name:file.name,size:file.size,lastModified:file.lastModified,partSize:Number(init.partSize)||PART_SIZE};
      completed=[];
      saveUpload(file,saved);
      setSavedUploads(old=>[...old.filter(item=>storageKey(item.file)!==storageKey(file)),{file,saved: saved!}]);
    }
    const byNumber=new Map(completed.map(p=>[p.PartNumber,p]));
    for(let part=1;part<=count;part++){
      if(byNumber.has(part)){
        update(Math.round(part/count*100),"Parte "+part+" de "+count+" já está salva no R2");
        continue;
      }
      const start=(part-1)*saved.partSize,end=Math.min(start+saved.partSize,file.size);
      update(Math.round((part-1)/count*100),"Preparando parte "+part+" de "+count);
      const signed=await api({action:"part",key:saved.key,uploadId:saved.uploadId,partNumber:part},"part");
      let etag="";
      for(let attempt=1;attempt<=3;attempt++){
        let response:Response;
        try { response=await fetch(signed.url,{method:"PUT",body:file.slice(start,end)}); }
        catch(error) {
          if(attempt===3)throw new UploadError("put-r2",new URL(signed.url).hostname,error instanceof Error?error.message:"Falha de conexão");
          await new Promise(resolve=>setTimeout(resolve,700*attempt));
          continue;
        }
        if(response.ok){
          etag=response.headers.get("ETag")||"";
          if(!etag)throw new Error("O R2 não devolveu ETag. Confira ExposeHeaders: ETag na regra CORS.");
          break;
        }
        if(attempt===3)throw new UploadError("put-r2",new URL(signed.url).hostname,"HTTP "+response.status+": falha ao enviar a parte "+part);
        await new Promise(resolve=>setTimeout(resolve,700*attempt));
      }
      const savedPart={PartNumber:part,ETag:etag};
      completed.push(savedPart);
      byNumber.set(part,savedPart);
      saveUpload(file,saved);
      update(Math.round(end/file.size*100),"Parte "+part+" de "+count+" enviada e registrada");
    }
    update(99,"Todas as partes estão no R2; confirmando o arquivo completo");
    const parts=Array.from(byNumber.values()).sort((a,b)=>a.PartNumber-b.PartNumber);
    const confirmation=await api({action:"complete",key:saved.key,uploadId:saved.uploadId,parts,expectedSize:file.size,expectedPartCount:count},"complete");
    if(confirmation.verified!==true||Number(confirmation.size)!==file.size||Number(confirmation.parts)!==count||!confirmation.bucket||!confirmation.endpointHost){
      throw new UploadError("complete",window.location.hostname,"O R2 não confirmou o arquivo integral; o progresso foi preservado.");
    }
    actualBucket=String(confirmation.bucket);
    actualEndpointHost=String(confirmation.endpointHost);
    clearSaved(file);
    setSavedUploads(old=>old.filter(item=>storageKey(item.file)!==storageKey(file)));
    update(100,"Arquivo integral confirmado no R2 ("+file.size+" bytes)");
   }
   setMessage("Todos os arquivos foram concluídos e confirmados no bucket "+actualBucket+" (R2: "+actualEndpointHost+").");
  }catch(error){
   if(error instanceof UploadError) setMessage("Falha na etapa "+error.stage+" | destino: "+error.hostname+" | erro: "+error.message+" | O progresso foi preservado para retomar.");
   else setMessage("Envio interrompido: "+(error instanceof Error?error.message:"erro desconhecido")+" | O progresso foi preservado quando possível.");
  }
  finally{setBusy(false);}
 }
 return <section className="mx-auto max-w-3xl space-y-6">
  <div><p className="text-sm text-muted-foreground">Chequetto · Administração</p><h1 className="mt-1 text-3xl font-semibold">Enviar microdados do ENEM</h1><p className="mt-2 text-sm text-muted-foreground">Envio de um arquivo por vez, em blocos de 16 MB, com retomada automática das partes já recebidas pelo R2.</p></div>
  <div className="rounded-2xl border bg-card p-5 space-y-4">
   <div className="flex items-center gap-3"><FileArchive className="text-primary"/><div><p className="font-medium">Arquivos do computador</p><p className="text-xs text-muted-foreground">Selecione os arquivos. Se o envio for interrompido, selecione novamente o mesmo arquivo para continuar.</p></div></div>
   <input ref={input} type="file" multiple disabled={busy} onChange={event=>setSavedUploads(Array.from(event.currentTarget.files||[]).flatMap(file=>{const saved=readSaved(file);return saved?[{file,saved}]:[]}))} className="block w-full text-sm file:mr-3 file:rounded-lg file:border file:bg-muted file:px-3 file:py-2"/>
   {savedUploads.map(({file,saved})=><div key={storageKey(file)} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"><span className="min-w-0 truncate">Envio salvo: {file.name}</span><button type="button" onClick={()=>discardSaved(file,saved)} disabled={busy} className="rounded-lg border px-3 py-2 font-medium disabled:opacity-50">Descartar envio salvo</button></div>)}
   {wrongHost&&<p role="alert" className="rounded-lg border border-amber-500/50 bg-amber-500/5 p-3 text-sm">Atenção: este endereço redireciona o envio. Abra <a className="font-semibold underline" href="https://www.chequetto.online/admin/microdados">https://www.chequetto.online/admin/microdados</a> antes de enviar.</p>}
   <div className="flex flex-wrap gap-3">
    <button onClick={send} disabled={busy||checkingR2} className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">{busy?<RefreshCw size={18} className="animate-spin"/>:<UploadCloud size={18}/>}{busy?"Enviando…":"Enviar ou retomar envio"}</button>
    <button type="button" onClick={checkR2} disabled={busy||checkingR2} className="inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold disabled:opacity-50">{checkingR2?<RefreshCw size={18} className="animate-spin"/>:<RefreshCw size={18}/>}Conferir arquivos no R2</button>
   </div>
  </div>
  {r2Location&&<div className="rounded-2xl border bg-card p-5 space-y-3">
   <h2 className="font-semibold">Arquivos armazenados no R2</h2>
   <p className="text-sm">Bucket real: <strong>{r2Location.bucket}</strong></p>
   <p className="text-sm">Endereço R2: <strong>{r2Location.endpointHost}</strong></p>
   {r2Objects.length===0?<p className="text-sm text-muted-foreground">Nenhum arquivo encontrado em enem/microdados/</p>:<ul className="space-y-2">{r2Objects.map(object=><li key={object.key} className="rounded-lg border p-3 text-sm">
    <p className="break-all font-medium">{object.key}</p>
    <p className="mt-1 text-muted-foreground">{formatBytes(object.size)} · {new Date(object.lastModified).toLocaleString("pt-BR")}</p>
   </li>)}</ul>}
  </div>}
  {files.length>0&&<div className="rounded-2xl border bg-card p-5 space-y-4"><h2 className="font-semibold">Progresso do envio</h2>{files.map((f,i)=><div key={f.name+"-"+i} className="space-y-1"><div className="flex justify-between gap-3 text-sm"><span className="truncate">{f.name}</span><span className="shrink-0 tabular-nums">{f.progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{width:f.progress+"%"}}/></div><p className="text-xs text-muted-foreground">{f.status}</p></div>)}</div>}
  {message&&<div role="status" className="rounded-xl border p-4 text-sm flex gap-2 items-start">{message.startsWith("Todos")?<CheckCircle2 className="shrink-0 text-green-600"/>:<AlertCircle className="shrink-0 text-destructive"/>}{message}</div>}
  <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 text-sm space-y-2"><p className="font-semibold">Configuração necessária uma única vez no R2</p><p>Em Configurações do bucket → CORS, mantenha esta regra para permitir o envio das partes e a leitura do ETag:</p><pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify([{AllowedOrigins:["https://www.chequetto.online","https://chequetto.online"],AllowedMethods:["PUT"],AllowedHeaders:["*"],ExposeHeaders:["ETag"],MaxAgeSeconds:3600}],null,2)}</pre><p className="text-xs text-muted-foreground">Mantenha o bucket privado. Não habilite URL pública.</p></div>
 </section>;
}
