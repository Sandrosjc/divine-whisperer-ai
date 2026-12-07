export type WeatherResult = {
  location: { name: string; region?: string; country?: string; lat: number; lon: number; localtime?: string };
  current: { tempC: number; feelsLikeC?: number; condition: string; code?: number; isDay?: boolean; humidity?: number; windKph?: number };
  forecast: { date: string; maxC: number; minC: number; rainChance?: number; condition?: string }[];
  alerts: { headline: string; severity?: string; effective?: string; expires?: string }[];
  source: "WeatherAPI" | "Open-Meteo";
};
const timeout = (ms = 6500) => AbortSignal.timeout(ms);
async function json<T>(url: string): Promise<T> {
  const r = await fetch(url, { signal: timeout(), headers: { "Accept": "application/json" } });
  if (!r.ok) throw new Error(`Weather provider returned ${r.status}`);
  return r.json() as Promise<T>;
}
const codeText: Record<number, string> = {
  0:"Céu limpo",1:"Predominantemente limpo",2:"Parcialmente nublado",3:"Nublado",45:"Neblina",48:"Nevoeiro",
  51:"Garoa fraca",53:"Garoa",55:"Garoa intensa",61:"Chuva fraca",63:"Chuva",65:"Chuva forte",
  71:"Neve fraca",73:"Neve",75:"Neve forte",80:"Pancadas fracas",81:"Pancadas",82:"Pancadas fortes",
  95:"Trovoada",96:"Trovoada e granizo",99:"Trovoada intensa"
};
async function openMeteo(place?: string, lat?: number, lon?: number): Promise<WeatherResult> {
  if (lat == null || lon == null) {
    if (!place) throw new Error("Informe uma cidade ou coordenadas.");
    const geo = await json<{results?:{name:string;admin1?:string;country:string;latitude:number;longitude:number}[]}>(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=pt&name=${encodeURIComponent(place)}`);
    const p = geo.results?.[0]; if (!p) throw new Error("Cidade não encontrada.");
    lat=p.latitude; lon=p.longitude;
    const data = await openMeteo(undefined, lat, lon);
    data.location = { ...data.location, name:p.name, ...(p.admin1 !== undefined ? { region:p.admin1 } : {}), country:p.country };
    return data;
  }
  const [w, reverse] = await Promise.all([
    json<any>(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=auto`),
    json<any>(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lon}&language=pt&format=json`).catch(()=>null)
  ]);
  const c=w.current, d=w.daily, r=reverse?.results?.[0] ?? reverse;
  return { location:{name:r?.name ?? "Sua região",...(r?.admin1 !== undefined ? { region:r.admin1 } : {}),...(r?.country !== undefined ? { country:r.country } : {}),lat,lon}, current:{tempC:c.temperature_2m,feelsLikeC:c.apparent_temperature,condition:codeText[c.weather_code] ?? "Condição variável",code:c.weather_code,isDay:!!c.is_day,humidity:c.relative_humidity_2m,windKph:c.wind_speed_10m}, forecast:(d.time??[]).map((date:string,i:number)=>({date,maxC:d.temperature_2m_max[i],minC:d.temperature_2m_min[i],rainChance:d.precipitation_probability_max?.[i],condition:codeText[d.weather_code[i]]})), alerts:[],source:"Open-Meteo" };
}
function weatherApiCode(code:number):number { if(code===1000)return 0; if(code===1003)return 2; if(code===1006||code===1009)return 3; if(code===1030||code===1135||code===1147)return 45; if(code>=1063&&code<=1201)return 61; if(code>=1240&&code<=1246)return 80; if(code>=1273)return 95; return 2; }
export async function getWeather(input:{city?:string;lat?:number;lon?:number}):Promise<WeatherResult>{
  const key=process.env["WEATHER_API_KEY"];
  if(key){
    try{
      const q=input.lat!=null&&input.lon!=null?`${input.lat},${input.lon}`:input.city;
      if(!q) throw new Error("Informe uma cidade ou coordenadas.");
      const w=await json<any>(`https://api.weatherapi.com/v1/forecast.json?key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}&days=3&aqi=no&alerts=yes&lang=pt`);
      return {location:{name:w.location.name,region:w.location.region,country:w.location.country,lat:w.location.lat,lon:w.location.lon,localtime:w.location.localtime},current:{tempC:w.current.temp_c,feelsLikeC:w.current.feelslike_c,condition:w.current.condition.text,code:weatherApiCode(w.current.condition.code),isDay:!!w.current.is_day,humidity:w.current.humidity,windKph:w.current.wind_kph},forecast:(w.forecast?.forecastday??[]).map((d:any)=>({date:d.date,maxC:d.day.maxtemp_c,minC:d.day.mintemp_c,rainChance:d.day.daily_chance_of_rain,condition:d.day.condition?.text})),alerts:(w.alerts?.alert??[]).map((a:any)=>({headline:a.headline,severity:a.severity,effective:a.effective,expires:a.expires})),source:"WeatherAPI"};
    }catch(e){console.warn("[weather] WeatherAPI indisponível; usando Open-Meteo.",e instanceof Error?e.message:"");}
  }
  return openMeteo(input.city,input.lat,input.lon);
}
