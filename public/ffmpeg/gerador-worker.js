// Dedicated worker for the original prompt-to-video studio. Never imported by /videos.
const SIMD_TEST = (() => { try { return WebAssembly.validate(Uint8Array.from([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,26,11])); } catch { return false; } })();
let ffmpeg = null;
async function loadEngine(){
 if(ffmpeg)return ffmpeg;
 const {FFmpeg}=await import("https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js");
 const instance=new FFmpeg();
 const candidates=SIMD_TEST?["https://unpkg.com/@ffmpeg/core@0.12.10/dist/umd/ffmpeg-core.js","https://unpkg.com/@ffmpeg/core@0.12.0/dist/umd/ffmpeg-core.js"]:["https://unpkg.com/@ffmpeg/core-st@0.12.10/dist/umd/ffmpeg-core.js","https://unpkg.com/@ffmpeg/core-st@0.12.0/dist/umd/ffmpeg-core.js"];
 let last;
 for(const js of candidates){try{const base=js.slice(0,js.lastIndexOf("/")+1);await instance.load({coreURL:js,wasmURL:base+"ffmpeg-core.wasm"});ffmpeg=instance;return ffmpeg;}catch(e){last=e;}}
 throw new Error("Não foi possível carregar FFmpeg WASM (SIMD="+SIMD_TEST+"): "+String(last));
}
self.onmessage=async(event)=>{
 const {id,command,files,args}=event.data||{};
 try{
  const engine=await loadEngine();
  if(command==="write"){for(const f of files||[])await engine.writeFile(f.name,f.data);self.postMessage({id,ok:true,stage:"loaded"});return;}
  if(command==="exec"){engine.on("progress",({progress})=>self.postMessage({id,stage:"progress",progress}));engine.on("log",({message})=>self.postMessage({id,stage:"log",message}));const code=await engine.exec(args||[]);self.postMessage({id,ok:code===0,code});return;}
  if(command==="read"){const data=await engine.readFile(event.data.name);self.postMessage({id,ok:true,data},[data.buffer]);return;}
  if(command==="delete"){for(const name of files||[])try{await engine.deleteFile(name);}catch{}self.postMessage({id,ok:true});return;}
  throw new Error("Comando desconhecido: "+command);
 }catch(error){self.postMessage({id,ok:false,error:error instanceof Error?error.message:String(error)});}
};
