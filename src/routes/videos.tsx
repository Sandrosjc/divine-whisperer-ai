import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownToLine,
  AudioLines,
  Check,
  Clapperboard,
  Clock3,
  Copy,
  FileVideo,
  Film,
  Link2,
  MessageSquareText,
  Play,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Upload,
  WandSparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";

const durations = [
  { label: "10s", seconds: 10 },
  { label: "20s", seconds: 20 },
  { label: "30s", seconds: 30 },
  { label: "40s", seconds: 40 },
  { label: "50s", seconds: 50 },
  { label: "60s · 1m", seconds: 60 },
  { label: "1m10s", seconds: 70 },
  { label: "1m30s", seconds: 90 },
  { label: "2m00s", seconds: 120 },
  { label: "2m30s", seconds: 150 },
  { label: "3m00s", seconds: 180 },
  { label: "3m30s", seconds: 210 },
  { label: "4m00s", seconds: 240 },
  { label: "4m30s", seconds: 270 },
  { label: "5m00s", seconds: 300 },
];

type InputMode = "link" | "file" | "prompt" | "media_prompt";
type Goal = "privacy" | "remix" | "creative_remix";
type OutputFormat = "vertical" | "cinema";

type ProcessResult = {
  status: string;
  mode: string;
  videoUrl: string | null;
  downloadUrl: string | null;
  extraction?: { title?: string; cover?: string | null; videoUrl?: string | null; watermarkFreeSource?: boolean } | null;
  creative?: {
    originalHook?: string;
    newHook?: string;
    trigger?: string;
    acts?: Array<{ title?: string; time?: string; narration?: string; visuals?: string }>;
  };
  broll?: Array<{ id: number; title: string; duration: number; pageUrl: string; videoUrl: string | null; source: string }>;
  sounds?: Array<{ id: number; name: string; duration: number; license: string; creator: string; previewUrl: string | null; pageUrl: string; query: string }>;
  privacy?: { sourceExtracted: boolean; metadataRemoval: string; message: string; hash: string | null };
  cinema?: { aspectRatio: string; treatment: string } | null;
  provider?: string;
  authorship?: { author: string; watermark: string; titleCard: string; renderStatus: string; c2paStatus: string; personalDataIncluded: false };
  generation?: { engine: string; narration: string; renderStatus: string };
};

export const Route = createFileRoute("/videos")({
  head: () => ({
    meta: [
      { title: "Super Modelador & Gerador de Vídeos | Chequetto AI" },
      {
        name: "description",
        content:
          "Limpe metadados para proteger sua privacidade, remodele vídeos com IA e transforme Shorts verticais em experiências Cinema 16:9 com o Chequetto.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Chequetto AI" },
      {
        property: "og:title",
        content: "Super Modelador & Gerador de Vídeos | Chequetto AI",
      },
      {
        property: "og:description",
        content:
          "Ferramentas para preparar, remodelar e adaptar vídeos em formatos verticais e Cinema 16:9.",
      },
      { property: "og:url", content: "https://www.chequetto.online/videos" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "twitter:title",
        content: "Super Modelador & Gerador de Vídeos | Chequetto AI",
      },
      {
        name: "twitter:description",
        content:
          "Limpeza de metadados, remodelagem criativa e conversão de Shorts para Cinema 16:9.",
      },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/videos" }],
  }),
  component: VideosPage,
});

function VideosPage() {
  const [inputMode, setInputMode] = useState<InputMode>("link");
  const [goal, setGoal] = useState<Goal>("remix");
  const [format, setFormat] = useState<OutputFormat>("vertical");
  const signaturePosition = "bottom-right" as const;
  const signatureText = "CHEQUETTO AI";
  const [duration, setDuration] = useState(60);
  const [sourceUrl, setSourceUrl] = useState("");
  const [prompt, setPrompt] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [mediaPromptFile, setMediaPromptFile] = useState<File | null>(null);
  const mediaPromptInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [renderedUrl, setRenderedUrl] = useState<string | null>(null);
  const [showHookAnalysis, setShowHookAnalysis] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  const mediaPromptPreviewUrl = useMemo(() => (mediaPromptFile ? URL.createObjectURL(mediaPromptFile) : ""), [mediaPromptFile]);
  const processingSteps = inputMode === "prompt" || inputMode === "media_prompt"
    ? ["Análise da ideia e imagem de referência", "Roteiro POV e direção visual", "Busca de cenas e efeitos licenciados", "Download das cenas e locução neural", "Mixagem de áudio e renderização MP4", "Player e download do vídeo final"]
    : goal === "creative_remix"
      ? ["Extração do vídeo", "Análise e roteiro criativo", "Busca de cenas e efeitos", "Transferência interna do vídeo para renderização", "Renderização com tratamento e assinatura", "Liberação do MP4 final"]
      : goal === "privacy"
        ? ["Extração do vídeo", "Verificação do arquivo e dos metadados disponíveis", "Entrega do arquivo-fonte e relatório"]
        : ["Extração sem marca d’água da plataforma", "Análise do gancho", "Roteiro em 3 atos", "Busca de cenas e efeitos", "Projeto preparado"];

  const acceptFile = (nextFile?: File) => {
    if (!nextFile) return;
    if (!["video/mp4", "video/quicktime"].includes(nextFile.type)) {
      toast.error("Selecione um vídeo MP4 ou MOV.");
      return;
    }
    setFile(nextFile);
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    acceptFile(event.target.files?.[0]);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    acceptFile(event.dataTransfer.files?.[0]);
  };

  const canPrepare = inputMode === "link" ? sourceUrl.trim().length > 0 : inputMode === "file" ? !!file : inputMode === "media_prompt" ? !!mediaPromptFile && prompt.trim().length > 0 : prompt.trim().length > 0;

  const copyPrompt = async () => {
    const text = prompt.trim();
    if (!text) {
      toast.info("Escreva primeiro as orientações do novo roteiro.");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Orientações copiadas.");
    } catch {
      toast.error("Não foi possível acessar a área de transferência.");
    }
  };

  const requestProcessing = async () => {
    if (!canPrepare) {
      toast.info("Informe um link, selecione um vídeo ou escreva seu comando.");
      return;
    }
    if (inputMode === "file") {
      if (goal !== "creative_remix" || !file) { toast.info("O modo por arquivo está disponível na Remodelagem criativa com assinatura."); return; }
      setIsProcessing(true); setProcessingError(null); setProgressStep(0); setResult(null); setRenderedUrl(null);
      try {
        const url = await renderOriginalVideo(file, format, duration, true, signaturePosition, signatureText);
        setRenderedUrl(url);
        setProgressStep(6);
        toast.success(`Vídeo renderizado com a assinatura ${signatureText.trim() || "CHEQUETTO AI"}.`);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Falha ao renderizar o vídeo.";
        setProcessingError(message);
        toast.error(message);
      } finally {
        setIsProcessing(false);
      }
      return;
    }
    setIsProcessing(true);
    setProgressStep(0);
    setProcessingError(null);
    setRenderedUrl(null);
    setResult(null);
    setShowHookAnalysis(false);
    try {
      let referenceImageData: string | undefined;
      if (inputMode === "media_prompt" && mediaPromptFile) {
        if (!mediaPromptFile.type.startsWith("image/")) throw new Error("O modo Imagem de Referência aceita PNG, JPG ou WEBP.");
        if (mediaPromptFile.size > 3 * 1024 * 1024) throw new Error("A imagem de referência deve ter até 3 MB.");
        referenceImageData = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Não foi possível ler a imagem."));
          reader.onerror = () => reject(new Error("Falha ao ler a imagem de referência."));
          reader.readAsDataURL(mediaPromptFile);
        });
      }
      const response = await fetch("/api/videos/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inputMode, goal, format, duration, sourceUrl: sourceUrl.trim(), prompt: prompt.trim(), referenceImageData }),
      });
      const responseText = await response.text();
      let payload: ProcessResult & { error?: string };
      try { payload = JSON.parse(responseText) as ProcessResult & { error?: string }; }
      catch { throw new Error(`O servidor respondeu HTTP ${response.status} sem um retorno JSON válido: ${responseText.slice(0, 180) || "resposta vazia"}`); }
      if (!response.ok) throw new Error(payload.error || `A preparação do projeto falhou (HTTP ${response.status}).`);
      setResult(payload);
      if (payload.mode === "generation") {
        const clips = (payload.broll ?? []).filter((item) => item.videoUrl).slice(0, 4);
        if (!clips.length) throw new Error("O roteiro foi criado, mas nenhum clipe de vídeo foi encontrado. Configure PEXELS_API_KEY ou PIXABAY_API_KEY na Vercel.");
        setProgressStep(3);
        const sourceFiles = await Promise.all(clips.map(async (clip, index) => {
          const mediaResponse = await fetch("/api/videos/process?source=" + encodeURIComponent(clip.videoUrl as string));
          if (!mediaResponse.ok) throw new Error("Não foi possível baixar a cena " + (index + 1) + " (" + mediaResponse.status + ").");
          const blob = await mediaResponse.blob();
          if (!blob.size) throw new Error("A cena " + (index + 1) + " veio vazia.");
          if (blob.size > 80 * 1024 * 1024) throw new Error("A cena " + (index + 1) + " excede 80 MB.");
          return new File([blob], "cena-" + (index + 1) + ".mp4", { type: "video/mp4" });
        }));
        setProgressStep(4);
        const narration = payload.generation?.narration?.trim();
        if (!narration) throw new Error("A IA não retornou um texto de locução para narrar.");
        const voiceResponse = await fetch("/api/videos/process", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "voice", inputMode, goal, format, duration, narration }),
        });
        if (!voiceResponse.ok) {
          let detail = "Não foi possível gerar a locução neural.";
          try { const failure = await voiceResponse.json() as { error?: string }; if (failure.error) detail = failure.error; } catch { /* resposta sem JSON */ }
          throw new Error(detail);
        }
        const voiceBlob = await voiceResponse.blob();
        if (!voiceBlob.size || voiceBlob.size > 25 * 1024 * 1024) throw new Error("O áudio de locução retornado está vazio ou excede 25 MB.");
        const voiceFile = new File([voiceBlob], "locucao-chequetto.mp3", { type: "audio/mpeg" });
        const licensedSounds = (payload.sounds ?? []).filter((sound) => sound.previewUrl && /creativecommons.org\/(publicdomain\/zero|licenses\/by\/)/i.test(sound.license)).slice(0, 3);
        if (!licensedSounds.length) throw new Error("Nenhum efeito sonoro com licença CC0 ou CC BY foi encontrado. Configure FREESOUND_API_KEY para incluir efeitos licenciados.");
        const soundFiles = await Promise.all(licensedSounds.map(async (sound, index) => {
          const soundResponse = await fetch("/api/videos/process?audio=" + encodeURIComponent(sound.previewUrl as string));
          if (!soundResponse.ok) throw new Error("Não foi possível baixar o efeito sonoro " + (index + 1) + ".");
          const soundBlob = await soundResponse.blob();
          if (!soundBlob.size || soundBlob.size > 12 * 1024 * 1024) throw new Error("O efeito sonoro " + (index + 1) + " está vazio ou excede 12 MB.");
          return new File([soundBlob], "efeito-" + (index + 1) + ".mp3", { type: "audio/mpeg" });
        }));
        setProgressStep(5);
        const rendered = await renderOriginalVideo(sourceFiles, format, duration, false, signaturePosition, signatureText, [voiceFile, ...soundFiles]);
        setRenderedUrl(rendered);
        setResult({ ...payload, status: "ready", generation: payload.generation ? { ...payload.generation, renderStatus: "MP4 renderizado com locução neural, efeitos Freesound mixados e assinatura visual aplicada" } : undefined });
        setProgressStep(6);
      } else if (goal === "creative_remix") {
        if (!payload.extraction?.videoUrl) throw new Error("A extração terminou, mas o provedor não retornou o endereço do arquivo de vídeo.");
        setProgressStep(3);
        const sourceResponse = await fetch(`/api/videos/process?source=${encodeURIComponent(payload.extraction.videoUrl)}`);
        if (!sourceResponse.ok) {
          let detail = `O servidor respondeu HTTP ${sourceResponse.status}.`;
          try { const failure = await sourceResponse.json() as { error?: string }; if (failure.error) detail = failure.error; } catch { /* resposta sem JSON */ }
          throw new Error(`Falha na transferência interna do vídeo para o renderizador: ${detail}`);
        }
        const mediaType = sourceResponse.headers.get("content-type")?.toLowerCase() ?? "";
        if (!(mediaType.startsWith("video/") || mediaType.includes("application/octet-stream"))) {
          throw new Error(`O endereço extraído não entregou um arquivo de vídeo (tipo recebido: ${mediaType || "não informado"}).`);
        }
        const sourceBlob = await sourceResponse.blob();
        if (!sourceBlob.size) throw new Error("O provedor retornou um arquivo de vídeo vazio.");
        if (sourceBlob.size > 150 * 1024 * 1024) throw new Error("O vídeo excede 150 MB e não pode ser renderizado no navegador.");
        setProgressStep(4);
        const sourceFile = new File([sourceBlob], "video-extraido.mp4", { type: mediaType.startsWith("video/") ? mediaType : "video/mp4" });
        const rendered = await renderOriginalVideo(sourceFile, format, duration, true, signaturePosition, signatureText);
        setRenderedUrl(rendered);
        setResult({ ...payload, status: "ready", authorship: payload.authorship ? { ...payload.authorship, renderStatus: "renderizado no navegador com FFmpeg WebAssembly", watermark: "aplicada durante todo o vídeo", titleCard: "aplicado nos primeiros 3 segundos" } : undefined });
        setProgressStep(6);
      } else {
        setProgressStep(processingSteps.length);
      }
      toast.success(goal === "creative_remix" ? "Vídeo criativo transformado e assinado está pronto para baixar." : goal === "privacy" ? "Extração concluída. Consulte o relatório sobre os metadados." : "Remodelagem preparada.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Falha no processamento do vídeo.";
      setProcessingError(message);
      toast.error(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const copyScript = async () => {
    const acts = result?.creative?.acts ?? [];
    const text = acts.map((act) => [act.title, act.time, act.narration, act.visuals].filter(Boolean).join("\n")).join("\n\n");
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Roteiro copiado.");
    } catch {
      toast.error("Não foi possível copiar o roteiro.");
    }
  };

  return (
    <main className="min-h-screen bg-[#0b1118] text-slate-100">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-7 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/10 text-[#d4af37]">
              <Clapperboard size={22} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d4af37]">Chequetto AI Studio</p>
              <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">Super Modelador de Vídeos</h1>
            </div>
          </div>
          <a href="/" className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-[#d4af37]/60 hover:text-[#e5c65d]">
            Voltar ao Chequetto
          </a>
        </header>

        <section className="grid gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-[#d4af37]">
            <Sparkles size={16} /> Estúdio de criação
          </div>
          <h2 className="max-w-3xl text-2xl font-semibold leading-tight text-white sm:text-3xl">Dê um novo formato à sua ideia.</h2>
          <p className="max-w-3xl text-sm leading-6 text-slate-400">
            Envie um vídeo ou descreva o resultado que deseja. Escolha o objetivo, o enquadramento e a duração antes de preparar seu projeto.
          </p>
        </section>

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(330px,0.85fr)]">
          <div className="space-y-5">
            <div className="rounded-2xl border border-white/10 bg-[#111a24] p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="font-semibold text-white">1. Escolha como deseja começar</h3>
                <span className="text-xs text-slate-500">Entrada do projeto</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
                <ModeButton active={inputMode === "link"} onClick={() => setInputMode("link")} icon={<Link2 size={18} />} title="Remodelar com Link" description="TikTok, Reels ou Shorts" />
                <ModeButton active={inputMode === "file"} onClick={() => setInputMode("file")} icon={<FileVideo size={18} />} title="Remodelar com Arquivo" description="MP4 ou MOV do dispositivo" />
                <ModeButton active={inputMode === "prompt"} onClick={() => setInputMode("prompt")} icon={<MessageSquareText size={18} />} title="Remodelar com Prompt" description="Comando criativo ou técnico" />
                <ModeButton active={inputMode === "media_prompt"} onClick={() => setInputMode("media_prompt")} icon={<Sparkles size={18} />} title="Imagem/vídeo + Prompt" description="Mídia de referência e instruções" />
              </div>

              {inputMode === "link" && (
                <div className="mt-4">
                  <label htmlFor="video-url" className="mb-2 block text-sm font-medium text-slate-300">Link do vídeo</label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input id="video-url" type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="Cole aqui a URL do TikTok, Instagram Reels ou YouTube Shorts" className="min-h-12 min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0b1118] px-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#d4af37]/70" />
                    <button type="button" onClick={() => setSourceUrl("")} className="min-h-12 rounded-xl border border-white/10 px-4 text-sm text-slate-400 transition hover:text-white">Limpar</button>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">Use links de vídeos aos quais você tem direito de acesso e autorização para editar.</p>
                </div>
              )}

              {inputMode === "file" && (
                <div
                  onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={onDrop}
                  className={`mt-4 rounded-xl border border-dashed p-6 text-center transition ${isDragging ? "border-[#d4af37] bg-[#d4af37]/10" : "border-white/20 bg-[#0b1118]"}`}
                >
                  <input ref={fileInputRef} type="file" accept="video/mp4,video/quicktime,.mp4,.mov" onChange={onFileChange} className="hidden" />
                  <Upload className="mx-auto mb-3 text-[#d4af37]" size={25} />
                  <p className="text-sm font-medium text-white">Arraste seu vídeo até aqui</p>
                  <p className="mt-1 text-xs text-slate-500">ou selecione um arquivo MP4 / MOV</p>
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="mt-4 rounded-lg bg-[#d4af37] px-4 py-2.5 text-sm font-semibold text-[#171717] transition hover:bg-[#e5c65d]">Selecionar vídeo</button>
                  {file && <div className="mx-auto mt-4 flex max-w-md items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 p-3 text-left"><span className="truncate text-xs text-slate-200">{file.name}</span><button type="button" aria-label="Remover vídeo" onClick={() => setFile(null)} className="text-slate-400 hover:text-white"><X size={16} /></button></div>}
                </div>
              )}

              {inputMode === "media_prompt" && (
                <div className="mt-4 space-y-4">
                  <div className="rounded-xl border border-dashed border-white/20 bg-[#0b1118] p-5 text-center">
                    <input ref={mediaPromptInputRef} type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" onChange={(event) => { const selected = event.target.files?.[0] ?? null; if (selected && !/^(image\/(png|jpeg|webp))$/.test(selected.type)) { toast.error("Use uma imagem PNG, JPG ou WEBP."); return; } setMediaPromptFile(selected); }} className="hidden" />
                    <Upload className="mx-auto mb-3 text-[#d4af37]" size={25} />
                    <p className="text-sm font-medium text-white">Envie uma imagem de referência</p>
                    <p className="mt-1 text-xs text-slate-500">Imagem PNG, JPG ou WEBP · até 3 MB</p>
                    <button type="button" onClick={() => mediaPromptInputRef.current?.click()} className="mt-4 rounded-lg bg-[#d4af37] px-4 py-2.5 text-sm font-semibold text-[#171717] transition hover:bg-[#e5c65d]">Selecionar imagem</button>
                    {mediaPromptFile && <div className="mx-auto mt-4 flex max-w-md items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 p-3 text-left"><span className="truncate text-xs text-slate-200">{mediaPromptFile.name}</span><button type="button" aria-label="Remover mídia" onClick={() => { setMediaPromptFile(null); if (mediaPromptInputRef.current) mediaPromptInputRef.current.value = ""; }} className="text-slate-400 hover:text-white"><X size={16} /></button></div>}
                  </div>
                  <div>
                    <label htmlFor="media-creative-prompt" className="mb-2 block text-sm font-medium text-slate-300">Prompt: descreva como deseja transformar a mídia</label>
                    <textarea id="media-creative-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={5} placeholder="Ex.: mantenha a história e os acontecimentos, mas mude o cenário para uma praia ao pôr do sol, com estilo cinematográfico..." className="w-full resize-y rounded-xl border border-white/10 bg-[#0b1118] p-4 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-[#d4af37]/70" />
                  </div>
                  <p className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2.5 text-xs leading-5 text-amber-100">A imagem será enviada ao provedor multimodal como referência visual para o roteiro e a seleção de cenas. Formatos aceitos: PNG, JPG e WEBP.</p>
                </div>
              )}

              {inputMode === "prompt" && (
                <div className="mt-4">
                  <label htmlFor="creative-prompt" className="mb-2 block text-sm font-medium text-slate-300">Descreva a transformação desejada</label>
                  <textarea id="creative-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={5} placeholder={'Ex.: “Mude o tom para mais dramático”, “Adicione uma introdução de suspense” ou “Use cores sóbrias e destaque o tema de negócios”.'} className="w-full resize-y rounded-xl border border-white/10 bg-[#0b1118] p-4 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-[#d4af37]/70" />
                  <div className="mt-2 flex flex-wrap gap-2">
                    {["Receita rápida: Mãos preparando massa artesanal", "Café gourmet: Preparo artesanal em primeira pessoa", "Cortes precisos de chef e temperos frescos", "Sobremesa de confeitaria: Montagem e finalização"].map((suggestion) => (
                      <button key={suggestion} type="button" onClick={() => setPrompt((current) => current ? `${current}. ${suggestion}` : suggestion)} className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-400 transition hover:border-[#d4af37]/50 hover:text-[#e5c65d]">{suggestion}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111a24] p-4 sm:p-5">
              <h3 className="mb-4 font-semibold text-white">2. Defina o objetivo do projeto</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <ChoiceCard active={goal === "privacy"} onClick={() => setGoal("privacy")} icon={<ShieldCheck size={20} />} title="Limpeza de metadados" description="Remove metadados técnicos e de localização desnecessários para proteger a privacidade. Preserva o conteúdo visual e sonoro, dentro dos limites da recodificação." />
                <ChoiceCard active={goal === "remix"} onClick={() => setGoal("remix")} icon={<WandSparkles size={20} />} title="Remodelagem normal" description="Mantém o fluxo anterior: extrai o vídeo sem a marca d’água da plataforma e prepara a remodelagem normal." />
                <ChoiceCard active={goal === "creative_remix"} onClick={() => setGoal("creative_remix")} icon={<Sparkles size={20} />} title="Remodelagem criativa + assinatura Chequetto AI" description="A IA Chequetto transforma o vídeo e grava a identificação CHEQUETTO AI durante toda a reprodução. Aceita URL TikTok ou arquivo MP4/MOV." />
              </div>
              {goal === "creative_remix" && (
                <div className="mt-4 rounded-xl border border-[#d4af37]/25 bg-[#0b1118] p-4">
                  <p className="text-sm font-semibold text-white">Assinatura fixa do teste</p>
                  <p className="mt-1 text-base font-bold tracking-wide text-[#f7d978]">CHEQUETTO AI</p>
                  <p className="mt-2 text-xs leading-5 text-slate-400">Aplicada automaticamente no canto inferior direito. O nome fica definido no código e não pode ser alterado nesta tela.</p>
                </div>
              )}
              <p className="mt-3 rounded-lg border border-[#d4af37]/20 bg-[#d4af37]/5 px-3 py-2.5 text-xs leading-5 text-slate-400">
                A limpeza de metadados é uma medida de privacidade. Ela não altera artificialmente o hash para contornar detecção de duplicidade nem garante classificação como conteúdo original pelas plataformas.
              </p>
            </div>
          </div>

          <aside className="space-y-5">
            <div className="rounded-2xl border border-white/10 bg-[#111a24] p-4 sm:p-5">
              <h3 className="mb-4 font-semibold text-white">3. Formato de saída</h3>
              <div className="grid grid-cols-2 gap-2">
                <FormatButton active={format === "vertical"} onClick={() => setFormat("vertical")} icon={<span className="inline-block h-5 w-3 rounded-sm border-2 border-current" />} title="Short Vertical" ratio="9:16" />
                <FormatButton active={format === "cinema"} onClick={() => setFormat("cinema")} icon={<span className="inline-block h-4 w-6 rounded-sm border-2 border-current" />} title="Cinema / Filme" ratio="16:9" />
              </div>
              {format === "cinema" && <div className="mt-3 rounded-lg bg-[#0b1118] p-3 text-xs leading-5 text-slate-400">Adaptação horizontal com Ambient Blur (fundo desfocado) ou composição com cenas B-roll, conforme o material disponível.</div>}
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111a24] p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="font-semibold text-white">4. Duração do vídeo</h3>
                <span className="flex items-center gap-1 text-xs text-slate-500"><Clock3 size={13} /> 10s a 5m</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {durations.map((item) => <button key={item.seconds} type="button" onClick={() => setDuration(item.seconds)} className={`min-h-10 rounded-lg border px-2 text-xs font-medium transition ${duration === item.seconds ? "border-[#d4af37] bg-[#d4af37]/15 text-[#e5c65d]" : "border-white/10 bg-[#0b1118] text-slate-400 hover:border-white/25 hover:text-white"}`}>{item.label}</button>)}
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-500">Em caso de sobrecarga, o serviço poderá sugerir a duração imediatamente inferior antes de iniciar o processamento.</p>
            </div>

            <div className="rounded-2xl border border-[#d4af37]/25 bg-gradient-to-br from-[#d4af37]/10 to-transparent p-4 sm:p-5">
              <div className="mb-2 flex items-center gap-2 text-[#e5c65d]"><AudioLines size={18} /><h3 className="font-semibold">Motores criativos</h3></div>
              <p className="text-xs leading-5 text-slate-400">A etapa de remodelagem poderá combinar locução neural, efeitos sonoros, trilhas e cenas B-roll. Audius, Freesound e Pixabay dependem de credenciais, licenças e integração de servidor válidas.</p>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-500"><span className="rounded-full border border-white/10 px-2 py-1">Locução neural</span><span className="rounded-full border border-white/10 px-2 py-1">Efeitos</span><span className="rounded-full border border-white/10 px-2 py-1">Trilhas</span><span className="rounded-full border border-white/10 px-2 py-1">B-roll</span></div>
            </div>
          </aside>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111a24] p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-white">5. Prévia e ações rápidas</h3>
              <p className="mt-1 text-xs text-slate-500">Confira o material de entrada antes de enviar para processamento.</p>
            </div>
            <span className={`rounded-full border px-3 py-1 text-xs ${processingError ? "border-red-400/20 bg-red-400/10 text-red-200" : result && !isProcessing ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-200" : "border-amber-400/20 bg-amber-400/10 text-amber-200"}`}>{processingError ? "Etapa com erro" : result && !isProcessing ? "Projeto concluído" : isProcessing ? "Processando projeto" : "Aguardando processamento"}</span>
          </div>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,0.65fr)]">
            <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#080d13]">
              {inputMode === "media_prompt" && mediaPromptFile?.type.startsWith("image/") && mediaPromptPreviewUrl ? <img src={mediaPromptPreviewUrl} alt="Prévia da imagem enviada" className="max-h-[480px] w-full object-contain" /> : renderedUrl || result?.videoUrl || previewUrl || (inputMode === "media_prompt" && mediaPromptPreviewUrl) ? <video src={renderedUrl || result?.videoUrl || previewUrl || mediaPromptPreviewUrl} poster={result?.extraction?.cover ?? undefined} controls playsInline className="max-h-[480px] w-full object-contain" /> : <div className="px-6 text-center"><Film className="mx-auto mb-3 text-slate-600" size={34} /><p className="text-sm text-slate-400">A prévia do vídeo aparecerá aqui</p><p className="mt-1 text-xs text-slate-600">Selecione um arquivo local para visualizar.</p></div>}
            </div>
            <div className="flex flex-col justify-between gap-4">
              <div className="space-y-3 rounded-xl border border-white/10 bg-[#0b1118] p-4 text-sm">
                <SummaryLine label="Entrada" value={inputMode === "link" ? (sourceUrl ? "Link informado" : "Aguardando link") : inputMode === "file" ? (file?.name ?? "Aguardando arquivo") : inputMode === "media_prompt" ? (mediaPromptFile?.name ?? "Aguardando imagem/vídeo") : (prompt ? "Prompt informado" : "Aguardando prompt")} />
                <SummaryLine label="Objetivo" value={goal === "privacy" ? "Limpeza de metadados" : goal === "creative_remix" ? "Remodelagem criativa + assinatura" : "Remodelagem normal"} />
                <SummaryLine label="Formato" value={format === "vertical" ? "Vertical · 9:16" : "Cinema · 16:9"} />
                <SummaryLine label="Duração" value={durations.find((item) => item.seconds === duration)?.label ?? "60s"} />
              </div>
              <button type="button" onClick={requestProcessing} disabled={!canPrepare || isProcessing} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-4 py-3 text-sm font-bold text-[#171717] transition hover:bg-[#e5c65d] disabled:cursor-not-allowed disabled:opacity-40">{isProcessing ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-[#171717]/30 border-t-[#171717]" /> Preparando projeto...</> : <><Play size={17} fill="currentColor" /> Preparar projeto de vídeo</>}</button>
              <div className="grid grid-cols-2 gap-2">
                <a href={renderedUrl || result?.downloadUrl || undefined} download="chequetto-video-chequetto.mp4" target="_blank" rel="noreferrer" aria-disabled={!renderedUrl && !result?.downloadUrl} className={`flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/10 px-3 text-xs ${renderedUrl || result?.downloadUrl ? "text-slate-200 hover:border-[#d4af37]/50 hover:text-[#e5c65d]" : "pointer-events-none text-slate-500"}`}><ArrowDownToLine size={14} /> Baixar MP4</a>
                <button type="button" onClick={copyPrompt} className="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-slate-300 transition hover:border-[#d4af37]/50 hover:text-[#e5c65d]"><Copy size={14} /> Copiar prompt</button>
                <button type="button" onClick={() => setShowHookAnalysis(true)} disabled={!result?.creative} className="col-span-2 flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-slate-300 transition hover:border-[#d4af37]/50 hover:text-[#e5c65d] disabled:cursor-not-allowed disabled:text-slate-500"><ScanSearch size={14} /> Ver raio-X do gancho viral</button>
              </div>
            </div>
          </div>
        </section>

        {(isProcessing || result || processingError) && (
          <section className="rounded-2xl border border-[#d4af37]/25 bg-[#111a24] p-4 sm:p-5" aria-live="polite">
            <div className="mb-3 flex items-center justify-between gap-3"><h3 className="font-semibold text-white">Processamento do projeto</h3><span className={`text-xs ${processingError ? "text-red-300" : "text-[#e5c65d]"}`}>{processingError ? `Falha na etapa ${Math.min(progressStep + 1, processingSteps.length)} de ${processingSteps.length}` : !isProcessing && progressStep === processingSteps.length ? `${processingSteps.length} de ${processingSteps.length} · Concluído` : `Etapa ${Math.min(progressStep + 1, processingSteps.length)} de ${processingSteps.length}`}</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#d4af37] transition-all duration-500" style={{ width: `${Math.max(8, (progressStep / processingSteps.length) * 100)}%` }} /></div>
            <ol className="mt-4 grid gap-2 sm:grid-cols-2">
              {processingSteps.map((step, index) => <li key={step} className={`flex items-center gap-2 text-xs ${index < progressStep ? "text-emerald-300" : index === progressStep && processingError ? "text-red-300" : index === progressStep ? "text-[#e5c65d]" : "text-slate-500"}`}><span className="grid h-5 w-5 place-items-center rounded-full border border-current">{index < progressStep ? "✓" : index === progressStep && processingError ? "!" : index + 1}</span>{step}</li>)}
            </ol>
            {processingError && <p role="alert" className="mt-3 rounded-lg border border-red-400/25 bg-red-400/5 p-3 text-xs leading-5 text-red-200">{processingError}</p>}
          </section>
        )}
        {result && (
          <section className="space-y-4 rounded-2xl border border-white/10 bg-[#111a24] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold text-white">Resultado do processamento</h3><span className="text-xs text-slate-400">{result.provider ? `IA: ${result.provider}` : result.mode === "privacy" ? "Extração TikWM" : "Projeto preparado"}</span></div>
            {result.privacy && <p className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-5 text-amber-100">{result.privacy.message}</p>}
            {result.generation && <div className="rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/5 p-4 text-xs leading-5 text-slate-200"><p className="font-semibold text-[#f7d978]">{result.generation.engine}</p><p className="mt-1">Renderização: {result.generation.renderStatus}.</p>{result.generation.narration && <p className="mt-2 whitespace-pre-wrap">Locução planejada: {result.generation.narration}</p>}</div>}
            {result.authorship && <div className="rounded-xl border border-amber-400/25 bg-amber-400/5 p-4 text-xs leading-5 text-amber-100">
              <p className="font-semibold text-amber-200">Plano de autoria — {result.authorship.author}</p>
              <p>Marca d'água: {result.authorship.watermark}. Título inicial: {result.authorship.titleCard}.</p>
              <p>Renderização: {result.authorship.renderStatus}. Credenciais C2PA: {result.authorship.c2paStatus}.</p>
              <p>Dados pessoais adicionais: não incluídos.</p>
              {result.status !== "ready" && <p className="mt-2 font-semibold">Este projeto ainda não gerou um MP4 remodelado. Não baixe o arquivo-fonte como se fosse o resultado final.</p>}
            </div>}
            {result.creative && (
              <>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-[#0b1118] p-4"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Gancho original</p><p className="text-sm text-slate-200">{result.creative.originalHook || result.extraction?.title || "Não informado"}</p></div>
                  <div className="rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/5 p-4"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#e5c65d]">Novo gancho psicológico</p><p className="text-sm text-white">{result.creative.newHook || "Não disponível"}</p><p className="mt-2 text-xs text-slate-400">Gatilho: {result.creative.trigger || "Não informado"}</p></div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold text-white">Roteiro completo em 3 atos</h4><button type="button" onClick={copyScript} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200 hover:border-[#d4af37]/50"><Copy size={14} /> Copiar roteiro</button></div>
                <div className="grid gap-3">
                  {(result.creative.acts ?? []).map((act, index) => <article key={`${act.title ?? "ato"}-${index}`} className="rounded-xl border border-white/10 bg-[#0b1118] p-4"><div className="flex flex-wrap justify-between gap-2"><h5 className="text-sm font-semibold text-[#e5c65d]">{act.title || `Ato ${index + 1}`}</h5><span className="text-xs text-slate-500">{act.time}</span></div><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-200">{act.narration}</p>{act.visuals && <p className="mt-2 text-xs text-slate-500">Visual: {act.visuals}</p>}</article>)}
                </div>
              </>
            )}
            {!!result.broll?.length && <div><h4 className="mb-2 font-semibold text-white">Cenas B-roll</h4><div className="grid gap-2 sm:grid-cols-2">{result.broll.map((item) => <a key={item.id} href={item.pageUrl} target="_blank" rel="noreferrer" className="rounded-xl border border-white/10 bg-[#0b1118] p-3 hover:border-[#d4af37]/40"><p className="text-sm font-medium text-slate-200">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.source} · {item.duration}s · {item.videoUrl ? "HD disponível" : "Página da mídia"}</p></a>)}</div></div>}
            {!!result.sounds?.length && <div><h4 className="mb-2 font-semibold text-white">Efeitos sonoros</h4><div className="grid gap-2 sm:grid-cols-3">{result.sounds.map((sound) => <article key={sound.id} className="rounded-xl border border-white/10 bg-[#0b1118] p-3"><p className="text-sm font-medium text-slate-200">{sound.name}</p><p className="mt-1 text-xs text-slate-500">{sound.query} · {sound.license}</p>{sound.previewUrl && <audio className="mt-2 w-full" controls preload="none" src={sound.previewUrl} />}</article>)}</div></div>}
            {result.cinema && <p className="rounded-lg border border-[#d4af37]/20 bg-[#d4af37]/5 p-3 text-xs leading-5 text-slate-300">{result.cinema.treatment}</p>}
            {!result.broll?.length && (result.mode === "remix" || result.mode === "creative_remix") && <p className="text-xs text-slate-500">Nenhuma cena B-roll foi retornada. Confira PIXABAY_API_KEY na Vercel.</p>}
            {!result.sounds?.length && (result.mode === "remix" || result.mode === "creative_remix") && <p className="text-xs text-slate-500">Nenhum efeito sonoro foi retornado. Confira FREESOUND_API_KEY na Vercel.</p>}
          </section>
        )}
        {showHookAnalysis && result?.creative && (
          <div role="dialog" aria-modal="true" aria-label="Raio-X do gancho viral" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setShowHookAnalysis(false)}>
            <div className="w-full max-w-2xl rounded-2xl border border-[#d4af37]/30 bg-[#111a24] p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <div className="mb-4 flex items-center justify-between gap-3"><h3 className="font-semibold text-white">Raio-X do gancho viral</h3><button type="button" onClick={() => setShowHookAnalysis(false)} aria-label="Fechar" className="text-slate-400 hover:text-white"><X /></button></div>
              <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-white/10 bg-[#0b1118] p-4"><p className="text-xs uppercase text-slate-500">Original</p><p className="mt-2 text-sm text-slate-200">{result.creative.originalHook || result.extraction?.title}</p></div><div className="rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/5 p-4"><p className="text-xs uppercase text-[#e5c65d]">Remodelado</p><p className="mt-2 text-sm text-white">{result.creative.newHook}</p><p className="mt-2 text-xs text-slate-400">Gatilho: {result.creative.trigger}</p></div></div>
            </div>
          </div>
        )}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-slate-600">
          <span>Chequetto AI · Super Modelador de Vídeos</span>
          <span className="flex items-center gap-1"><Check size={13} className="text-[#d4af37]" /> Seus arquivos locais permanecem no navegador até o envio.</span>
        </footer>
      </div>
    </main>
  );
}


async function renderOriginalVideo(source: File | File[], outputFormat: OutputFormat, maxDuration: number, creative = false, signaturePosition: "top-left" | "top-right" | "bottom-left" | "bottom-right" = "bottom-right", signatureText = "CHEQUETTO AI", audioTracks: File[] = []): Promise<string> {
  type FF = {
    on(event: "log", callback: (event: { message: string; type: string }) => void): void;
    load(options: { coreURL: string; wasmURL: string; classWorkerURL: string }): Promise<boolean>;
    writeFile(name: string, data: Uint8Array): Promise<void>;
    exec(args: string[]): Promise<number>;
    readFile(name: string): Promise<Uint8Array>;
    terminate(): void;
  };
  const ffModuleUrl = "https://esm.sh/@ffmpeg/ffmpeg@0.12.10";
  const ffModule = await import(/* @vite-ignore */ ffModuleUrl) as { FFmpeg: new () => FF };
  const ff = new ffModule.FFmpeg();
  const ffmpegLogs: string[] = [];
  ff.on("log", ({ message }) => {
    if (message) {
      ffmpegLogs.push(message);
      if (ffmpegLogs.length > 12) ffmpegLogs.shift();
    }
  });
  // Use URLs HTTPS diretas: importar o core por blob: dentro do worker pode falhar
  // em navegadores móveis/CSP. O core ESM é servido com CORS pelo unpkg.
  const core = "https://unpkg.com/@ffmpeg/core@0.12.10/dist/esm";
  const width = outputFormat === "vertical" ? 1080 : 1920;
  const height = outputFormat === "vertical" ? 1920 : 1080;
  const makeOverlay = async (kind: "intro" | "signature") => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Não foi possível preparar a assinatura visual.");
    ctx.textBaseline = "middle";
    if (kind === "intro") {
      ctx.fillStyle = "rgba(7, 12, 19, 0.82)";
      ctx.fillRect(width * 0.07, height * 0.12, width * 0.86, height * 0.19);
      ctx.fillStyle = "#D4AF37";
      ctx.fillRect(width * 0.07, height * 0.12, width * 0.012, height * 0.19);
      ctx.textAlign = "center";
      ctx.shadowColor = "rgba(0,0,0,.55)";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "#F7D978";
      ctx.font = "700 " + Math.round(width * 0.052) + "px Arial";
      ctx.fillText("CRIADO COM", width / 2, height * 0.185, width * 0.78);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 " + Math.round(width * 0.064) + "px Arial";
      ctx.fillText("CHEQUETTO AI", width / 2, height * 0.255, width * 0.8);
    } else {
      const padX = width * 0.028;
      const boxW = width * 0.43;
      const boxH = height * 0.064;
      const x = signaturePosition.endsWith("right") ? width - boxW - width * 0.035 : width * 0.035;
      const y = signaturePosition.startsWith("bottom") ? height - boxH - height * 0.035 : height * 0.035;
      ctx.fillStyle = "rgba(7, 12, 19, 0.86)";
      ctx.fillRect(x, y, boxW, boxH);
      ctx.fillStyle = "#D4AF37";
      ctx.fillRect(x, y, width * 0.009, boxH);
      ctx.textAlign = "left";
      ctx.shadowColor = "rgba(0,0,0,.65)";
      ctx.shadowBlur = 7;
      ctx.fillStyle = "#F7D978";
      ctx.font = "700 " + Math.round(width * 0.027) + "px Arial";
      ctx.fillText("CHEQUETTO AI", x + padX, y + boxH * 0.39, boxW - padX * 1.5);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "600 " + Math.round(width * 0.014) + "px Arial";
      ctx.fillText("GERADO COM IA", x + padX, y + boxH * 0.73, boxW - padX * 1.5);
    }
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Falha ao gerar a arte da assinatura.")), "image/png"));
    return new Uint8Array(await blob.arrayBuffer());
  };
  try {
    const coreURL = core + "/ffmpeg-core.js";
    const wasmURL = core + "/ffmpeg-core.wasm";
    const classWorkerURL = new URL("/ffmpeg/worker.js", window.location.origin).href;
    await ff.load({ coreURL, wasmURL, classWorkerURL });
    const sources = (Array.isArray(source) ? source : [source]).slice(0, 4);
    if (!sources.length) throw new Error("Nenhum clipe foi recebido para a montagem.");
    const [inputBytes, introBytes, signatureBytes] = await Promise.all([
      Promise.all(sources.map((item) => item.arrayBuffer().then((value) => new Uint8Array(value)))),
      makeOverlay("intro"),
      makeOverlay("signature"),
    ]);
    const inputNames = sources.map((item, index) => "scene-" + index + ".mp4");
    await Promise.all(inputNames.map((name, index) => ff.writeFile(name, inputBytes[index] as Uint8Array)));
    await ff.writeFile("intro.png", introBytes);
    await ff.writeFile("signature.png", signatureBytes);
    const audioNames = audioTracks.map((_, index) => "audio-" + index + ".mp3");
    await Promise.all(audioNames.map((name, index) => audioTracks[index]!.arrayBuffer().then((value) => ff.writeFile(name, new Uint8Array(value)))));
    const visualTreatment = creative ? ",eq=saturation=1.16:contrast=1.06:brightness=0.008,unsharp=5:5:0.45:3:3:0.0" : "";
    const markWidth = Math.round(width * 0.34);
    const markHeight = Math.round(height * 0.10);
    const markMarginX = Math.round(width * 0.025);
    const markMarginY = Math.round(height * 0.025);
    const markX = signaturePosition.endsWith("right") ? width - markWidth - markMarginX : markMarginX;
    const markY = signaturePosition.startsWith("bottom") ? height - markHeight - markMarginY : markMarginY;
    const authorizedSignatureCleanup = creative
      ? ",delogo=x=" + markX + ":y=" + markY + ":w=" + markWidth + ":h=" + markHeight + ":show=0"
      : "";
    const segmentDuration = maxDuration / sources.length;
    const sceneFilters = sources.map((_, index) =>
      "[" + index + ":v]setpts=PTS-STARTPTS,scale=" + width + ":" + height + ":force_original_aspect_ratio=increase,crop=" + width + ":" + height + visualTreatment + ",fps=30,trim=duration=" + segmentDuration + ",setpts=PTS-STARTPTS[v" + index + "]"
    );
    const concatInputs = sources.map((_, index) => "[v" + index + "]").join("");
    const overlayStart = sources.length;
    let graph =
      sceneFilters.join(";") + ";" + concatInputs + "concat=n=" + sources.length + ":v=1:a=0[base];" +
      "[base]null[scene];[" + overlayStart + ":v]format=rgba[intro];[scene][intro]overlay=0:0:enable=lt(t\\,3):eof_action=repeat:shortest=0:format=auto[titled];" +
      "[" + (overlayStart + 1) + ":v]format=rgba[signature];[titled][signature]overlay=0:0:eof_action=repeat:shortest=0:format=auto[outv]";
    if (audioTracks.length) {
      const audioStart = overlayStart + 2;
      const audioFilters = audioTracks.map((_, index) => {
        const inputIndex = audioStart + index;
        if (index === 0) return "[" + inputIndex + ":a]aresample=44100,volume=1.0,apad,atrim=duration=" + maxDuration + "[voice]";
        const delay = Math.round(maxDuration * (index / (audioTracks.length + 1)) * 1000);
        return "[" + inputIndex + ":a]aresample=44100,volume=0.22,adelay=" + delay + "|" + delay + ",apad,atrim=duration=" + maxDuration + "[sfx" + index + "]";
      });
      const audioLabels = ["[voice]", ...audioTracks.slice(1).map((_, index) => "[sfx" + (index + 1) + "]")].join("");
      audioFilters.push(audioLabels + "amix=inputs=" + audioTracks.length + ":duration=longest:dropout_transition=2,alimiter=limit=0.95[aout]");
      graph += ";" + audioFilters.join(";");
    }
    const args = ["-hide_banner", "-y"];
    for (const name of inputNames) args.push("-stream_loop", "-1", "-i", name);
    args.push("-loop", "1", "-framerate", "30", "-i", "intro.png", "-loop", "1", "-framerate", "30", "-i", "signature.png");
    for (const name of audioNames) args.push("-i", name);
    args.push("-filter_complex", graph, "-map", "[outv]");
    if (audioTracks.length) args.push("-map", "[aout]", "-c:a", "aac", "-b:a", "192k");
    else args.push("-an");
    args.push(
      "-t", String(maxDuration),
      "-c:v", "libx264", "-preset", "ultrafast", "-crf", "24", "-pix_fmt", "yuv420p",
      "-map_metadata", "-1",
      "-metadata", "title=Chequetto POV Cinema",
      "-metadata", "album=Chequetto Video Studio",
      "-metadata", "publisher=Chequetto",
      "-metadata", "encoded_by=Chequetto Video Engine",
      "-metadata", "creation_time=" + new Date().toISOString(),
      "-metadata", "comment=Montagem audiovisual Chequetto; cenas de apoio licenciadas, assinatura visual aplicada.",
      "-movflags", "+faststart", "chequetto-assinado.mp4"
    );
    const exit = await ff.exec(args);
    if (exit !== 0) {
      const diagnostic = ffmpegLogs.slice(-6).join(" | ");
      throw new Error("O FFmpeg encerrou a renderização com erro." + (diagnostic ? " Detalhes: " + diagnostic : " Tente um MP4/MOV menor ou com codec H.264."));
    }
    const output = await ff.readFile("chequetto-assinado.mp4");
    if (!output.byteLength) throw new Error("A renderização terminou sem gerar um arquivo MP4 válido.");
    return URL.createObjectURL(new Blob([output as BlobPart], { type: "video/mp4" }));
  } catch (error) {
    if (error instanceof Error && /worker|wasm|core|load/i.test(error.message)) {
      throw new Error("Falha ao iniciar o motor de vídeo. Atualize a página e tente novamente. Detalhe técnico: " + error.message);
    }
    throw error;
  } finally {
    ff.terminate();
  }
}
function ModeButton({ active, onClick, icon, title, description }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; description: string }) {
  return <button type="button" onClick={onClick} className={`flex min-h-[82px] items-center gap-3 rounded-xl border p-3 text-left transition ${active ? "border-[#d4af37]/70 bg-[#d4af37]/10 text-[#e5c65d]" : "border-white/10 bg-[#0b1118] text-slate-300 hover:border-white/25"}`}><span className={active ? "text-[#d4af37]" : "text-slate-500"}>{icon}</span><span className="min-w-0"><span className="block text-sm font-semibold">{title}</span><span className="mt-1 block text-xs leading-4 text-slate-500">{description}</span></span></button>;
}

function ChoiceCard({ active, onClick, icon, title, description }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; description: string }) {
  return <button type="button" onClick={onClick} className={`rounded-xl border p-4 text-left transition ${active ? "border-[#d4af37]/70 bg-[#d4af37]/10" : "border-white/10 bg-[#0b1118] hover:border-white/25"}`}><span className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg ${active ? "bg-[#d4af37]/15 text-[#d4af37]" : "bg-white/5 text-slate-500"}`}>{icon}</span><span className="block text-sm font-semibold text-white">{title}</span><span className="mt-2 block text-xs leading-5 text-slate-400">{description}</span></button>;
}

function FormatButton({ active, onClick, icon, title, ratio }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; ratio: string }) {
  return <button type="button" onClick={onClick} className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border transition ${active ? "border-[#d4af37]/70 bg-[#d4af37]/10 text-[#e5c65d]" : "border-white/10 bg-[#0b1118] text-slate-400 hover:border-white/25"}`}><span>{icon}</span><span className="text-xs font-semibold">{title}</span><span className="text-[11px] opacity-70">{ratio}</span></button>;
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return <div className="flex items-start justify-between gap-3"><span className="text-xs text-slate-500">{label}</span><span className="max-w-[65%] break-words text-right text-xs font-medium text-slate-200">{value}</span></div>;
}
