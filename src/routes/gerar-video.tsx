import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { salvarProjeto } from "@/lib/gerador/armazenamento";
import type { Roteiro, Formato } from "@/lib/gerador/tipos";
import { renderProject, replaceNarration } from "@/lib/gerador/montagem";

export const Route = createFileRoute("/gerar-video")({
  head: () => ({ meta: [{ title: "Gerar vídeo | Chequetto AI" }, { name: "description", content: "Crie vídeos originais com prompt, imagens e narração." }] }),
  component: Gerador,
});

const voices = ["Kore", "Puck", "Charon", "Fenrir", "Aoede", "Leda", "Orus", "Zephyr"];
const styles = ["calmo", "animado", "professor", "chef", "narrador"];
type ReferenceTab = "image" | "video";
type VoiceMode = "auto" | "custom";

function Gerador() {
  const [prompt, setPrompt] = useState("");
  const [referenceTab, setReferenceTab] = useState<ReferenceTab>("image");
  const [images, setImages] = useState<File[]>([]);
  const [referenceVideo, setReferenceVideo] = useState<File | null>(null);
  const [voiceMode, setVoiceMode] = useState<VoiceMode>("auto");
  const [voice, setVoice] = useState("Kore");
  const [style, setStyle] = useState("narrador");
  const [customVoice, setCustomVoice] = useState<File | null>(null);
  const [format, setFormat] = useState<Formato>("vertical");
  const [resolution, setResolution] = useState<"720p" | "1080p">("720p");
  const [duration, setDuration] = useState(60);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  const [outputs, setOutputs] = useState<any>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [more, setMore] = useState(false);
  const [script, setScript] = useState<Roteiro | null>(null);
  const [projectId] = useState("gerador-" + Date.now());

  const imageUrls = useMemo(() => images.map((file) => URL.createObjectURL(file)), [images]);
  useEffect(() => () => imageUrls.forEach((url) => URL.revokeObjectURL(url)), [imageUrls]);
  useEffect(() => {
    const blob = outputs?.narrated || outputs?.noVoice;
    if (!blob) { setVideoUrl(""); return; }
    const url = URL.createObjectURL(blob);
    setVideoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outputs]);

  useEffect(() => {
    setResolution(format === "vertical" ? "720p" : "1080p");
  }, [format]);

  function chooseImages(files: FileList | null) {
    if (!files) return;
    const incoming = Array.from(files).filter((file) => file.type.startsWith("image/"));
    setImages((current) => [...current, ...incoming].slice(0, 4));
  }

  function download(name: string, blob: Blob) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function createFallbackFrame(title: string, caption: string, vertical: boolean): Promise<Blob> {
    const canvas = document.createElement("canvas");
    canvas.width = vertical ? 720 : 1280; canvas.height = vertical ? 1280 : 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas indisponível para criar o quadro visual.");
    const width = canvas.width, height = canvas.height;
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#080d14"); gradient.addColorStop(1, "#182536");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#D4AF37"; ctx.lineWidth = Math.max(3, width * 0.006);
    ctx.strokeRect(width * 0.055, height * 0.055, width * 0.89, height * 0.89);
    ctx.fillStyle = "#D4AF37"; ctx.fillRect(width * 0.12, height * 0.25, width * 0.12, 5);
    ctx.textAlign = "center"; ctx.fillStyle = "#F7D978";
    ctx.font = "bold " + Math.round(width * 0.045) + "px Arial";
    ctx.fillText("CHEQUETTO AI", width / 2, height * 0.19);
    const wrap = (value: string, max: number) => { const words = value.trim().split(/\\s+/); const lines: string[] = []; let line = ""; for (const word of words) { const candidate = line ? line + " " + word : word; if (ctx.measureText(candidate).width > max && line) { lines.push(line); line = word; } else line = candidate; } if (line) lines.push(line); return lines.slice(0, 7); };
    ctx.font = "bold " + Math.round(width * 0.052) + "px Arial"; ctx.fillStyle = "#FFFFFF";
    const titleLines = wrap(title || "Cena do vídeo", width * 0.76); const lineHeight = width * 0.068;
    let y = height * 0.43 - ((titleLines.length - 1) * lineHeight) / 2;
    titleLines.forEach((line) => { ctx.fillText(line, width / 2, y); y += lineHeight; });
    ctx.font = Math.round(width * 0.028) + "px Arial"; ctx.fillStyle = "#D7DEE8";
    wrap(caption, width * 0.74).forEach((line, index) => ctx.fillText(line, width / 2, height * 0.68 + index * width * 0.04));
    ctx.font = "bold " + Math.round(width * 0.022) + "px Arial"; ctx.fillStyle = "#F7D978";
    ctx.fillText("Created with www.chequetto.online", width / 2, height * 0.91);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Falha ao gerar quadro Canvas.")), "image/png"));
  }

  async function generate() {
    if (prompt.trim().length < 10) { setError("Escreva um prompt com pelo menos 10 caracteres."); return; }
    if (referenceTab === "video" && referenceVideo) {
      setError("A análise automática de vídeo de referência ainda não está disponível nesta versão. Use a aba Imagem ou somente o prompt.");
      return;
    }
    if (voiceMode === "custom" && !customVoice) { setError("Selecione seu arquivo de voz MP3 ou WAV."); return; }
    setBusy(true); setError(""); setOutputs(null); setProgress(0);
    try {
      setStatus("Criando roteiro…"); setProgress(5);
      const scriptResponse = await fetch("/api/gerador/roteiro", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, duration }),
      });
      const scriptData = await scriptResponse.json();
      if (!scriptResponse.ok) throw new Error(scriptData.error || "Falha ao criar roteiro.");
      let next: Roteiro = scriptData;
      next = { ...next, cenas: next.cenas.map((scene, index) => ({ ...scene, imagemBlob: images.length ? images[index % images.length] : undefined })) };
      setScript(next);
      await salvarProjeto({ id: projectId, updatedAt: Date.now(), prompt, duration, format, voice, style, script: next } as any);
      setStatus("Preparando imagens…"); setProgress(15);
      for (let i = 0; i < next.cenas.length; i++) {
        if (next.cenas[i].imagemBlob) continue;
        let imageBlob: Blob | null = null;
        try {
          const mediaResponse = await fetch("/api/gerador/midia", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: next.cenas[i].descricao_visual, orientation: format }),
          });
          const mediaData = await mediaResponse.json().catch(() => ({ items: [] }));
          const imageUrl = mediaData.items?.[0]?.url;
          if (mediaResponse.ok && imageUrl) {
            const imageResponse = await fetch(imageUrl);
            if (imageResponse.ok) imageBlob = await imageResponse.blob();
          }
        } catch (mediaError) {
          console.warn("[gerar-video] mídia externa indisponível; usando quadro Chequetto.", mediaError);
        }
        if (!imageBlob) imageBlob = await createFallbackFrame(next.cenas[i].legenda || next.titulo, next.cenas[i].descricao_visual || next.cenas[i].narracao, format === "vertical");
        next.cenas[i] = { ...next.cenas[i], imagemBlob: imageBlob };
        setProgress(15 + Math.round(((i + 1) / next.cenas.length) * 25));
      }
      if (voiceMode === "auto") {
        for (let i = 0; i < next.cenas.length; i++) {
          setStatus("Gerando narração " + (i + 1) + " de " + next.cenas.length + "…");
          const voiceResponse = await fetch("/api/gerador/voz", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: next.cenas[i].narracao, voice, style }),
          });
          if (!voiceResponse.ok) {
            const data = await voiceResponse.json().catch(() => ({}));
            if (voiceResponse.status === 429) throw new Error("Cota de voz esgotada. Use Continuar depois e tente novamente mais tarde.");
            throw new Error(data.error || "Falha ao gerar a narração.");
          }
          next.cenas[i] = { ...next.cenas[i], audio: await voiceResponse.blob() };
          setProgress(40 + Math.round(((i + 1) / next.cenas.length) * 30));
        }
      }
      setScript(next);
      await salvarProjeto({ id: projectId, updatedAt: Date.now(), prompt, duration, format, voice, style, script: next } as any);
      setStatus("Montando o vídeo…"); setProgress(72);
      let result = await renderProject(next, format, { onProgress: (value: number, label: string) => { setProgress(72 + Math.round(value * 0.28)); setStatus(label); } });
      if (voiceMode === "custom" && customVoice) {
        setStatus("Aplicando sua voz…");
        const narrated = await replaceNarration(result.noVoice, customVoice, { onProgress: (value: number, label: string) => { setProgress(value); setStatus(label); } });
        result = { ...result, narrated };
      }
      setOutputs(result); setProgress(100); setStatus("Vídeo pronto!");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Erro inesperado ao gerar o vídeo.");
      setStatus("");
    } finally { setBusy(false); }
  }

  const durationLabel = referenceVideo ? Math.round(referenceVideo.size / 1000000) + " MB" : ({30:"30 segundos",60:"1 minuto",120:"2 minutos",180:"3 minutos",240:"4 minutos",300:"5 minutos"} as Record<number,string>)[duration];
  return (
    <main className="min-h-screen bg-[#080d14] px-4 py-6 text-white">
      <div className="mx-auto max-w-3xl">
        <Link to="/videos" className="text-sm text-amber-300">← Voltar aos vídeos</Link>
        <header className="mb-6 mt-4"><p className="text-xs font-semibold uppercase tracking-[.22em] text-amber-300">Chequetto AI Studio</p><h1 className="mt-2 text-3xl font-bold">Gerar vídeo</h1><p className="mt-2 text-sm text-slate-400">Descreva sua ideia, escolha referências e gere seu vídeo em um único fluxo.</p></header>

        <section className="space-y-6 rounded-2xl border border-white/10 bg-[#101823] p-4 sm:p-6">
          <div><label htmlFor="video-prompt" className="mb-2 block text-base font-semibold">Seu prompt</label><textarea id="video-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={5} maxLength={12000} placeholder="Descreva o vídeo que deseja criar: cenas, ambiente, ações, estilo e narração…" className="w-full rounded-xl border border-white/10 bg-[#080d14] p-4 text-sm outline-none focus:border-amber-300" /></div>

          <div><h2 className="mb-3 text-base font-semibold">Referência <span className="font-normal text-slate-400">(opcional)</span></h2>
            <div className="mb-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setReferenceTab("image")} className={`rounded-xl border p-4 font-semibold ${referenceTab === "image" ? "border-amber-300 bg-amber-300/10 text-amber-200" : "border-white/10 bg-black/20"}`}>📷 Imagem</button>
              <button type="button" onClick={() => setReferenceTab("video")} className={`rounded-xl border p-4 font-semibold ${referenceTab === "video" ? "border-amber-300 bg-amber-300/10 text-amber-200" : "border-white/10 bg-black/20"}`}>🎥 Vídeo</button>
            </div>
            {referenceTab === "image" ? <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-amber-300/50 bg-[#080d14] p-5 text-center"><span className="text-3xl">📷</span><span className="mt-2 font-semibold text-amber-100">Toque para escolher até 4 imagens</span><span className="mt-1 text-xs text-slate-400">JPG, PNG ou WebP</span><input type="file" accept="image/*" multiple className="sr-only" onChange={(event) => { chooseImages(event.target.files); event.currentTarget.value = ""; }} /></label> : <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-amber-300/50 bg-[#080d14] p-5 text-center"><span className="text-3xl">🎥</span><span className="mt-2 font-semibold text-amber-100">Toque para escolher 1 vídeo (até 5 min)</span><span className="mt-1 text-xs text-slate-400">MP4 ou MOV · análise de referência ainda não habilitada</span><input type="file" accept="video/mp4,video/quicktime,video/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) { const url = URL.createObjectURL(file); const video = document.createElement("video"); video.preload = "metadata"; video.onloadedmetadata = () => { URL.revokeObjectURL(url); if (video.duration > 300) setError("O vídeo deve ter no máximo 5 minutos."); else setReferenceVideo(file); }; video.src = url; } event.currentTarget.value = ""; }} /></label>}
            {referenceTab === "image" && images.length > 0 && <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{images.map((file, index) => <div key={file.name + file.lastModified + index} className="relative overflow-hidden rounded-lg border border-white/10"><img src={imageUrls[index]} alt={"Referência " + (index + 1)} className="h-28 w-full object-cover" /><button type="button" onClick={() => setImages((current) => current.filter((_, i) => i !== index))} aria-label="Remover imagem" className="absolute right-2 top-2 h-7 w-7 rounded-full bg-black/80 text-lg">×</button></div>)}</div>}
            {referenceTab === "video" && referenceVideo && <div className="mt-3 rounded-lg border border-white/10 p-3"><video controls playsInline className="max-h-56 w-full rounded-lg" src={URL.createObjectURL(referenceVideo)} /><p className="mt-2 text-xs text-slate-400">{referenceVideo.name} · {durationLabel}</p><button type="button" onClick={() => setReferenceVideo(null)} className="mt-2 text-sm text-amber-200">Remover vídeo</button></div>}
          </div>

          <div><h2 className="mb-3 text-base font-semibold">Voz</h2><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setVoiceMode("auto")} className={`rounded-xl border p-3 font-semibold ${voiceMode === "auto" ? "border-amber-300 bg-amber-300/10 text-amber-200" : "border-white/10"}`}>Voz automática</button><button type="button" onClick={() => setVoiceMode("custom")} className={`rounded-xl border p-3 font-semibold ${voiceMode === "custom" ? "border-amber-300 bg-amber-300/10 text-amber-200" : "border-white/10"}`}>Colar minha voz</button></div>
            {voiceMode === "auto" ? <div className="mt-3 grid grid-cols-2 gap-3"><label className="text-sm text-slate-300">Voz Gemini<select value={voice} onChange={(event) => setVoice(event.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#080d14] p-3 text-white">{voices.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-sm text-slate-300">Estilo<select value={style} onChange={(event) => setStyle(event.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#080d14] p-3 text-white">{styles.map((item) => <option key={item}>{item}</option>)}</select></label></div> : <label className="mt-3 block rounded-xl border border-dashed border-white/20 p-4 text-sm text-slate-300">Escolha sua narração MP3 ou WAV<input type="file" accept="audio/mpeg,audio/wav,audio/*" onChange={(event) => setCustomVoice(event.target.files?.[0] || null)} className="mt-2 block w-full text-xs" />{customVoice && <span className="mt-2 block text-amber-200">{customVoice.name}</span>}</label>}
          </div>

          <div><h2 className="mb-3 text-base font-semibold">Proporção</h2><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setFormat("vertical")} className={`rounded-xl border p-4 text-left ${format === "vertical" ? "border-amber-300 bg-amber-300/10" : "border-white/10"}`}>📱 <b className="block">Celular 9:16</b></button><button type="button" onClick={() => setFormat("horizontal")} className={`rounded-xl border p-4 text-left ${format === "horizontal" ? "border-amber-300 bg-amber-300/10" : "border-white/10"}`}>🖥️ <b className="block">Computador 16:9</b></button></div></div>

          <div><h2 className="mb-3 text-base font-semibold">Resolução</h2><div className="grid grid-cols-2 gap-2">{(["720p","1080p"] as const).map((item) => <button key={item} type="button" onClick={() => setResolution(item)} className={`rounded-xl border p-3 font-semibold ${resolution === item ? "border-amber-300 bg-amber-300/10 text-amber-200" : "border-white/10"}`}>{item}</button>)}</div><p className="mt-1 text-xs text-slate-500">Resolução escolhida: {resolution}. O renderizador atual usa 720p vertical e 720p horizontal.</p></div>

          <div><h2 className="mb-3 text-base font-semibold">Duração</h2>{referenceTab === "video" && referenceVideo ? <p className="rounded-lg bg-black/20 p-3 text-sm text-slate-300">Duração do arquivo: {durationLabel}. A análise e reprodução da estrutura do vídeo de referência ainda não está disponível.</p> : <select value={duration} onChange={(event) => setDuration(Number(event.target.value))} className="w-full rounded-xl border border-white/10 bg-[#080d14] p-3 text-white">{[[30,"30 s"],[60,"1 min"],[120,"2 min"],[180,"3 min"],[240,"4 min"],[300,"5 min"]].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select>}</div>

          <button type="button" disabled={busy || prompt.trim().length < 10 || (referenceTab === "video" && !!referenceVideo)} onClick={generate} className="w-full rounded-xl bg-amber-300 px-5 py-5 text-lg font-extrabold text-black shadow-lg shadow-amber-300/10 disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Gerando seu vídeo…" : "🎬 GERAR VÍDEO"}</button>
          {busy && <div className="space-y-2"><div className="h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-amber-300 transition-all" style={{ width: progress + "%" }} /></div><p className="text-center text-sm text-slate-300">{progress}% · {status}</p></div>}
          {error && <div role="alert" className="rounded-lg border border-red-400/30 bg-red-950/30 p-3 text-sm text-red-200">{error}</div>}
          {outputs && videoUrl && <div className="space-y-3 rounded-xl border border-amber-300/30 p-3"><h2 className="font-semibold text-amber-200">Seu vídeo está pronto</h2><video controls playsInline src={videoUrl} className="w-full rounded-lg" /><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => download("chequetto-video.mp4", outputs.narrated || outputs.noVoice)} className="rounded-lg bg-amber-300 p-3 font-bold text-black">Baixar MP4</button><button type="button" onClick={() => download("chequetto-sem-voz.mp4", outputs.noVoice)} className="rounded-lg border border-white/20 p-3 font-semibold">Baixar MP4 sem voz</button></div></div>}
          <div><button type="button" onClick={() => setMore((value) => !value)} className="text-sm text-slate-400 underline">{more ? "Ocultar" : "Mais opções"}</button>{more && <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-white/10 p-3"><button type="button" disabled={!script} onClick={() => script && download("roteiro.json", new Blob([JSON.stringify(script, null, 2)], { type: "application/json" }))} className="rounded-lg border border-white/10 p-2 text-sm">Roteiro JSON</button><button type="button" disabled={!outputs?.srt} onClick={() => outputs?.srt && download("legendas.srt", outputs.srt)} className="rounded-lg border border-white/10 p-2 text-sm">Legendas SRT</button><button type="button" disabled={!outputs?.script} onClick={() => outputs?.script && download("roteiro.txt", outputs.script)} className="rounded-lg border border-white/10 p-2 text-sm">Roteiro TXT</button><button type="button" disabled={!outputs?.voice} onClick={() => outputs?.voice && download("narracao.wav", outputs.voice)} className="rounded-lg border border-white/10 p-2 text-sm">Narração WAV</button></div>}</div>
        </section>
        <footer className="mt-6 text-center text-xs text-slate-600">Chequetto AI · Gerador de vídeos · v2.0</footer>
      </div>
    </main>
  );
}
