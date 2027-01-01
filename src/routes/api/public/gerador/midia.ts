import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const Body = z.object({ query: z.string().trim().min(2).max(300), orientation: z.enum(["vertical","horizontal"]).default("vertical") });
const replacements: Record<string,string> = { pizza:"pizza", massa:"dough", frigideira:"skillet", cozinha:"kitchen", senhora:"woman", mulher:"woman", ingredientes:"ingredients", queijo:"cheese", tomate:"tomato", molho:"sauce", comida:"food", receita:"recipe", bancada:"counter", cortar:"cutting", misturar:"mixing", preparar:"cooking" };
function keywords(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().split(/[^a-z]+/).filter(Boolean).map(word=>replacements[word]||word).slice(0,3).join(" ") || "food cooking";
}
export const Route = createFileRoute("/api/public/gerador/midia")({
 server:{handlers:{POST:async({request})=>{
  const parsed=Body.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return Response.json({error:"Descrição visual inválida."},{status:400});
  const key=process.env["PIXABAY_API_KEY"];
  if(!key)return Response.json({videos:[],items:[],fallback:true},{headers:{"Cache-Control":"no-store"}});
  const q=keywords(parsed.data.query);
  try {
   const url=new URL("https://pixabay.com/api/videos/");
   url.searchParams.set("key",key); url.searchParams.set("q",q); url.searchParams.set("safesearch","true"); url.searchParams.set("per_page","8");
   const response=await fetch(url,{signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw new Error("Pixabay Videos HTTP "+response.status);
   const data=await response.json() as any;
   const videos=(data.hits??[]).map((hit:any)=>{const files=hit.videos??{};const file=files.medium??files.small??files.tiny??files.large;return file?.url?{id:hit.id,url:file.url,duration:hit.duration,tags:hit.tags}:null;}).filter(Boolean).slice(0,4);
   if(videos.length)return Response.json({videos,items:[],fallback:false},{headers:{"Cache-Control":"no-store"}});
  } catch(error) { console.warn("[gerador/midia] Pixabay Videos:",error); }
  try {
   const url=new URL("https://pixabay.com/api/");
   url.searchParams.set("key",key);url.searchParams.set("q",q);url.searchParams.set("image_type","photo");url.searchParams.set("orientation",parsed.data.orientation);url.searchParams.set("safesearch","true");url.searchParams.set("per_page","8");
   const response=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw new Error("Pixabay Images HTTP "+response.status);
   const data=await response.json() as any;
   const items=(data.hits??[]).map((hit:any)=>({id:hit.id,url:hit.largeImageURL??hit.webformatURL,preview:hit.previewURL,tags:hit.tags})).filter((item:any)=>item.url);
   return Response.json({videos:[],items,fallback:items.length===0},{headers:{"Cache-Control":"no-store"}});
  } catch(error) {console.error("[gerador/midia] Pixabay:",error);return Response.json({videos:[],items:[],fallback:true},{headers:{"Cache-Control":"no-store"}});}
 }}}});
