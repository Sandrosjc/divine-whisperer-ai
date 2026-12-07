import { useEffect, useState } from "react";
import { Cloud, CloudDrizzle, CloudRain, Sun, CloudSun, CloudLightning, CloudFog, LoaderCircle } from "lucide-react";
type Weather={location:{name:string;region?:string};current:{tempC:number;condition:string;code?:number};source:string};
function Icon({code=2}:{code?:number|undefined}){const C=code===0||code===1?Sun:code===2?CloudSun:code===3?Cloud:code===45||code===48?CloudFog:code>=95?CloudLightning:code>=51?CloudRain:CloudDrizzle;return <C size={16} className="text-[#D4AF37]"/>}
export function WeatherWidget(){
 const [data,setData]=useState<Weather|null>(null);const [busy,setBusy]=useState(false);
 useEffect(()=>{let active=true;const load=(body:Record<string,number>)=>{setBusy(true);fetch("/api/public/weather",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}).then(r=>r.ok?r.json():null).then(v=>{if(active&&v?.current)setData(v)}).catch(()=>{}).finally(()=>{if(active)setBusy(false)})};
 if("geolocation" in navigator){navigator.geolocation.getCurrentPosition(p=>load({lat:p.coords.latitude,lon:p.coords.longitude}),()=>{}, {enableHighAccuracy:false,timeout:5000,maximumAge:3600000});}
 return()=>{active=false}},[]);
 if(!data&&!busy)return null;
 return <div title={data?data.current.condition:"Obtendo clima com sua permissão"} className="flex min-w-0 max-w-[132px] items-center gap-1.5 rounded-full border border-[#D4AF37]/25 px-2 py-1 text-[11px] text-muted-foreground sm:max-w-none sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs">{busy&&!data?<LoaderCircle size={14} className="animate-spin"/>:data?<><Icon code={data.current.code}/><span className="font-medium text-foreground">{Math.round(data.current.tempC)}°C</span><span className="max-w-24 truncate">{data.location.name}</span></>:null}</div>;
}
