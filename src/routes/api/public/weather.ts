import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { getWeather } from "@/lib/weather.server";
const Body=z.object({city:z.string().trim().min(2).max(100).optional(),lat:z.number().min(-90).max(90).optional(),lon:z.number().min(-180).max(180).optional()}).refine(v=>!!v.city||(v.lat!==undefined&&v.lon!==undefined),{message:"Informe cidade ou coordenadas."});
export const Route=createFileRoute("/api/public/weather")({server:{handlers:{POST:async({request})=>{const parsed=Body.safeParse(await request.json().catch(()=>null));if(!parsed.success)return Response.json({error:"invalid_request"},{status:400});try{return Response.json(await getWeather(parsed.data),{headers:{"Cache-Control":"public, s-maxage=600, stale-while-revalidate=1800"}});}catch(e){return Response.json({error:e instanceof Error?e.message:"weather_unavailable"},{status:502});}}}}});
