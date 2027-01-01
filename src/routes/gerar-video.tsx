import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { salvarProjeto } from "@/lib/gerador/armazenamento";
import type { Roteiro, Formato } from "@/lib/gerador/tipos";
import { renderProject } from "@/lib/gerador/montagem";

export const Route = createFileRoute("/gerar-video")({
  head: () => ({
    meta: [
      { title: "Gerar vídeo | Chequetto AI" },
      { name: "description", content: "Crie vídeos originais com prompt, imagens e narração automática." },
    ],
  }),
  component: Gerador,
});

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const DURATIONS = [
  { value: 30, label: "30s" },
  { value: 60, label: "1 min" },
  { value: 120, label: "2 min" },
  { value: 180, label: "3 min" },
];

function Gerador() {
  const [prompt, setPrompt] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [format, setFormat] = useState<Formato>("vertical");
  const [resolution, setResolution] = useState<"720p" | "1080p">("720p");
  const [duration, setDuration] = useState(60);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  const [outputs, setOutputs] = useState<any>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [projectId] = useState("gerador-" + Date.now());

  const imageUrls = useMemo(() => images.map((file) => URL.createObjectURL(file)), [images]);
  useEffect(() => () => imageUrls.forEach((url) => URL.revokeObjectURL(url)), [imageUrls]);

  useEffect(() => {
    const blob = outputs?.narrated || outputs?.noVoice;
    if (!blob) {
      setVideoUrl("");
      return;
    }
    const url = URL.createObjectURL(blob);
    setVideoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outputs]);

  function chooseImages(files: FileList | null) {
    if (!files) return;
    const incoming = Array.from(files).filter((file) => IMAGE_TYPES.has(file.type));
    setImages((current) => [...current, ...incoming].slice(0, 6));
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
    canvas.width = vertical ? 720 : 1280;
    canvas.height = vertical ? 1280 : 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas indisponível para criar o quadro visual.");
    const width = canvas.width;
    const height = canvas.height;
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#080d14");
    gradient.addColorStop(1, "#182536");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#D4AF37";
    ctx.lineWidth = Math.max(3, width * 0.006);
    ctx.strokeRect(width * 0.055, height * 0.055, width * 0.89, height * 0.89);
    ctx.textAlign = "center";
    ctx.fillStyle = "#F7D978";
    ctx.font = "bold " + Math.round(width * 0.045) + "px Arial";
    ctx.fillText("CHEQUETTO AI", width / 2, height * 0.19);
    const wrap = (value: string, max: number) => {
      const words = value.trim().split(/\s+/);
      const lines: string[] = [];
      let line = "";
      for (const word of words) {
        const candidate = line ? line + " " + word : word;
        if (ctx.measureText(candidate).width > max && line) {
          lines.push(line);
          line = word;
        } else line = candidate;
      }
      if (line) lines.push(line);
      return lines.slice(0, 7);
    };
    ctx.font = "bold " + Math.round(width * 0.052) + "px Arial";
    ctx.fillStyle = "#FFFFFF";
    const titleLines = wrap(title || "Cena do vídeo", width * 0.76);
    const lineHeight = width * 0.068;
    let y = height * 0.43 - ((titleLines.length - 1) * lineHeight) / 2;
    titleLines.forEach((line) => {
      ctx.fillText(line, width / 2, y);
      y += lineHeight;
    });
    ctx.font = Math.round(width * 0.028) + "px Arial";
    ctx.fillStyle = "#D7DEE8";
    wrap(caption, width * 0.74).forEach((line, index) => {
      ctx.fillText(line, width / 2, height * 0.68 + index * width * 0.04);
    });
    ctx.font = "bold " + Math.round(width * 0.022) + "px Arial";
    ctx.fillStyle = "#F7D978";
    ctx.fillText("Created with www.chequetto.online", width / 2, height * 0.91);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Falha ao gerar quadro Canvas.")), "image/png"),
    );
  }

  async function generate() {
    if (prompt.trim().length < 10) {
      setError("Descreva o vídeo com pelo menos 10 caracteres.");
      return;
    }
    setBusy(true);
    setError("");
    setOutputs(null);
    setProgress(0);
    try {
      setStatus("Criando roteiro…");
      setProgress(5);
      const scriptResponse = await fetch("/api/public/gerador/roteiro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, duration }),
      });
      const scriptData = await scriptResponse.json();
      if (!scriptResponse.ok) throw new Error(scriptData.error || "Falha ao criar roteiro.");

      let next: Roteiro = scriptData;
      next = {
        ...next,
        cenas: next.cenas.map((scene, index) => ({
          ...scene,
          ...(images[index % images.length] ? { imagemBlob: images[index % images.length]! } : {}),
        })),
      };
      setStatus("Preparando as cenas…");
      setProgress(15);

      for (let i = 0; i < next.cenas.length; i++) {
        const scene = next.cenas[i];
        if (!scene) continue;
        if (scene.imagemBlob) continue;
        let imageBlob: Blob | null = null;
        try {
          const mediaResponse = await fetch("/api/public/gerador/midia", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: scene.descricao_visual, orientation: format }),
          });
          const mediaData = await mediaResponse.json().catch(() => ({ items: [] }));
          const videoUrl = mediaData.videos?.[0]?.url;
          if (mediaResponse.ok && videoUrl) {
            const videoResponse = await fetch(videoUrl);
            if (videoResponse.ok && (videoResponse.headers.get("content-type") || "").includes("video/")) {
              const videoBlob = await videoResponse.blob();
              if (videoBlob.size > 100000) scene.videoBlob = videoBlob;
            }
          }
          const imageUrl = mediaData.items?.[0]?.url;
          if (!scene.videoBlob && mediaResponse.ok && imageUrl) {
            const imageResponse = await fetch(imageUrl);
            if (imageResponse.ok) imageBlob = await imageResponse.blob();
          }
        } catch (mediaError) {
          console.warn("[gerar-video] mídia externa indisponível; usando quadro Chequetto.", mediaError);
        }
        if (!imageBlob) {
          imageBlob = await createFallbackFrame(
            scene.legenda || next.titulo,
            scene.descricao_visual || scene.narracao,
            format === "vertical",
          );
        }
        next.cenas[i] = { ...scene, imagemBlob: imageBlob };
        setProgress(15 + Math.round(((i + 1) / next.cenas.length) * 25));
      }

      await salvarProjeto({
        id: projectId,
        updatedAt: Date.now(),
        prompt,
        duration,
        format,
        resolution,
        script: next,
      } as any);

      for (let i = 0; i < next.cenas.length; i++) {
        const scene = next.cenas[i];
        if (!scene) continue;
        setStatus("Preparando narração automática " + (i + 1) + " de " + next.cenas.length + "…");
        const voiceResponse = await fetch("/api/public/gerador/voz", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: scene.narracao, style: "narrador" }),
        });
        const voiceContentType = voiceResponse.headers.get("content-type") || "";
        if (!voiceResponse.ok || !voiceContentType.toLowerCase().startsWith("audio/")) {
          const data = await voiceResponse.json().catch(() => ({}));
          if (voiceResponse.status === 429) throw new Error("Limite de narração atingido. Tente novamente mais tarde.");
          throw new Error(data.error || "Não foi possível gerar a narração automática.");
        }
        const voiceBlob = await voiceResponse.blob();
        if (voiceBlob.size < 100 || !voiceBlob.type.toLowerCase().startsWith("audio/")) throw new Error("A narração retornou um arquivo de áudio inválido.");
        next.cenas[i] = { ...scene, audio: voiceBlob };
        setProgress(40 + Math.round(((i + 1) / next.cenas.length) * 30));
      }

      await salvarProjeto({
        id: projectId,
        updatedAt: Date.now(),
        prompt,
        duration,
        format,
        resolution,
        script: next,
      } as any);

      setStatus("Montando seu vídeo…");
      setProgress(72);
      const result = await renderProject(next, format, {
        onProgress: (value: number, label: string) => {
          setProgress(72 + Math.round(value * 0.28));
          setStatus(label);
        },
      }, resolution);
      setOutputs(result);
      setProgress(100);
      setStatus("Vídeo pronto!");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Erro inesperado ao gerar o vídeo.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  }

  const selectedFormat = format === "vertical" ? "Short / Reels (9:16)" : "Vídeo (16:9)";

  return (
    <main className="min-h-screen bg-[#080d14] px-4 py-6 text-white">
      <div className="mx-auto max-w-3xl">
        <Link to="/videos" className="text-sm text-amber-300">← Voltar aos vídeos</Link>
        <header className="mb-6 mt-4">
          <p className="text-xs font-semibold uppercase tracking-[.22em] text-amber-300">Chequetto AI Studio</p>
          <h1 className="mt-2 text-3xl font-bold">Gerar vídeo</h1>
          <p className="mt-2 text-sm text-slate-400">Sua ideia em vídeo, com narração automática.</p>
        </header>

        <section className="space-y-6 rounded-2xl border border-white/10 bg-[#101823] p-4 sm:p-6">
          <div>
            <label htmlFor="video-prompt" className="mb-2 block text-base font-semibold">1. Prompt</label>
            <textarea
              id="video-prompt"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              rows={7}
              maxLength={12000}
              placeholder="Descreva o vídeo que deseja criar: cenas, ambiente, ações, estilo e o que deve ser narrado…"
              className="w-full rounded-xl border border-white/10 bg-[#080d14] p-4 text-sm leading-6 outline-none focus:border-amber-300"
            />
          </div>

          <div>
            <h2 className="mb-2 text-base font-semibold">2. Enviar imagens <span className="font-normal text-slate-400">(opcional)</span></h2>
            <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-amber-300/40 bg-[#080d14] p-5 text-center">
              <span className="text-3xl">📷</span>
              <span className="mt-2 font-semibold text-amber-100">Toque para enviar até 6 imagens</span>
              <span className="mt-1 text-xs text-slate-400">JPG, PNG ou WebP</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={busy || images.length >= 6}
                className="sr-only"
                onChange={(event) => {
                  chooseImages(event.target.files);
                  event.currentTarget.value = "";
                }}
              />
            </label>
            {images.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                {images.map((file, index) => (
                  <div key={file.name + file.lastModified + index} className="relative overflow-hidden rounded-lg border border-white/10">
                    <img src={imageUrls[index]} alt={"Imagem " + (index + 1)} className="h-24 w-full object-cover" />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setImages((current) => current.filter((_, i) => i !== index))}
                      aria-label={"Remover imagem " + (index + 1)}
                      className="absolute right-1 top-1 h-7 w-7 rounded-full bg-black/80 text-lg"
                    >×</button>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-2 text-xs text-slate-500">{images.length}/6 imagens selecionadas. Elas serão distribuídas pelas cenas em sequência.</p>
          </div>

          <div>
            <h2 className="mb-3 text-base font-semibold">3. Formato da tela</h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setFormat("vertical")}
                aria-pressed={format === "vertical"}
                className={`rounded-xl border p-4 text-left font-semibold ${format === "vertical" ? "border-amber-300 bg-amber-300/10 text-amber-200" : "border-white/10 bg-black/20"}`}
              >📱 Short / Reels (9:16)</button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setFormat("horizontal")}
                aria-pressed={format === "horizontal"}
                className={`rounded-xl border p-4 text-left font-semibold ${format === "horizontal" ? "border-amber-300 bg-amber-300/10 text-amber-200" : "border-white/10 bg-black/20"}`}
              >🖥️ Vídeo (16:9)</button>
            </div>
          </div>

          <div>
            <h2 className="mb-3 text-base font-semibold">4. Resolução</h2>
            <div className="grid grid-cols-2 gap-2">
              {(["720p", "1080p"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  disabled={busy}
                  onClick={() => setResolution(item)}
                  aria-pressed={resolution === item}
                  className={`rounded-xl border p-3 font-semibold ${resolution === item ? "border-amber-300 bg-amber-300/10 text-amber-200" : "border-white/10"}`}
                >{item}</button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-3 text-base font-semibold">5. Duração</h2>
            <div className="grid grid-cols-4 gap-2">
              {DURATIONS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  disabled={busy}
                  onClick={() => setDuration(item.value)}
                  aria-pressed={duration === item.value}
                  className={`rounded-xl border p-3 text-sm font-semibold ${duration === item.value ? "border-amber-300 bg-amber-300/10 text-amber-200" : "border-white/10"}`}
                >{item.label}</button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={busy || prompt.trim().length < 10}
            onClick={generate}
            className="w-full rounded-xl bg-amber-300 px-5 py-5 text-lg font-extrabold text-black shadow-lg shadow-amber-300/10 disabled:cursor-not-allowed disabled:opacity-40"
          >{busy ? "Gerando seu vídeo…" : "🎬 GERAR VÍDEO"}</button>

          {busy && (
            <div className="space-y-2" aria-live="polite">
              <div className="h-3 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-amber-300 transition-all" style={{ width: progress + "%" }} />
              </div>
              <p className="text-center text-sm text-slate-300">{progress}% · {status}</p>
            </div>
          )}
          {error && <div role="alert" className="rounded-lg border border-red-400/30 bg-red-950/30 p-3 text-sm text-red-200">{error}</div>}

          {outputs && videoUrl && (
            <div className="space-y-3 rounded-xl border border-amber-300/30 p-3">
              <h2 className="font-semibold text-amber-200">Seu vídeo está pronto</h2>
              <p className="text-xs text-slate-400">{selectedFormat} · {resolution} · {DURATIONS.find((item) => item.value === duration)?.label}</p>
              <video controls playsInline src={videoUrl} className="w-full rounded-lg" />
              <button
                type="button"
                onClick={() => download("chequetto-video.mp4", outputs.narrated || outputs.noVoice)}
                className="w-full rounded-lg bg-amber-300 p-4 font-bold text-black"
              >Baixar Vídeo MP4</button>
              {outputs.noVoice && (
                <button
                  type="button"
                  onClick={() => download("chequetto-video-sem-voz.mp4", outputs.noVoice)}
                  className="w-full rounded-lg p-2 text-xs text-slate-400 underline"
                >Baixar sem voz</button>
              )}
            </div>
          )}
        </section>
        <footer className="mt-6 text-center text-xs text-slate-600">Chequetto AI · Gerador de vídeos</footer>
      </div>
    </main>
  );
}
