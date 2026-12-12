import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownToLine,
  AudioLines,
  Check,
  Clapperboard,
  Copy,
  FileVideo,
  Film,
  Image as ImageIcon,
  Link2,
  Package,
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

type InputMode = "link" | "file" | "prompt" | "media_prompt";
type Goal = "privacy" | "remix" | "creative_remix";
type OutputFormat = "vertical" | "cinema";
type SeoLanguage = "pt" | "en" | "both";
type SeoLocale = "pt" | "en";
type SeoPack = { titulo: string; descricao: string; hashtags: string[]; tags: string[]; thumb_texto: string; thumb_destaque: string };
type VideoFrame = { label: string; dataUrl: string; score: number; qualityOk: boolean };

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
  const [channelStyle, setChannelStyle] = useState<"recipes" | "birds" | "garden">("recipes");
  const signaturePosition = "top-left" as const;
  const signatureText = "www.chequetto.online";
  const [duration, setDuration] = useState(60);
  const [sourceUrl, setSourceUrl] = useState("");
  const [prompt, setPrompt] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [mediaPromptFile, setMediaPromptFile] = useState<File | null>(null);
  const mediaPromptInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderTimeInfo, setRenderTimeInfo] = useState("");
  const [renderFinalizing, setRenderFinalizing] = useState(false);
  const [recipeTitle, setRecipeTitle] = useState("");
  const [audioMode, setAudioMode] = useState<"original_music" | "music_only" | "original_only">("original_music");
  const [musicTrack, setMusicTrack] = useState<{ name: string; author: string; license: string } | null>(null);
  const [musicBytes, setMusicBytes] = useState<Uint8Array | null>(null);
  const [musicLoading, setMusicLoading] = useState(false);
  const [musicWarning, setMusicWarning] = useState("");
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [processingDiagnostic, setProcessingDiagnostic] = useState<string[]>([]);
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [renderedUrl, setRenderedUrl] = useState<string | null>(null);
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  const [voiceProvider, setVoiceProvider] = useState<string | null>(null);
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  const voiceAudioRef = useRef<HTMLAudioElement>(null);
  const [showHookAnalysis, setShowHookAnalysis] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [seoLanguage, setSeoLanguage] = useState<SeoLanguage>("both");
  const [seoChannel, setSeoChannel] = useState<"recipes" | "birds" | "garden">("recipes");
  const [seoSourceTitle, setSeoSourceTitle] = useState("");
  const [isGeneratingPackage, setIsGeneratingPackage] = useState(false);
  const [packageProgress, setPackageProgress] = useState("");
  const [packageError, setPackageError] = useState("");
  const [seoPacks, setSeoPacks] = useState<Partial<Record<SeoLocale, SeoPack>>>({});
  const [thumbnailFrames, setThumbnailFrames] = useState<VideoFrame[]>([]);
  const [selectedFrames, setSelectedFrames] = useState<Partial<Record<SeoLocale, number>>>({});
  const [thumbnailPreviews, setThumbnailPreviews] = useState<Partial<Record<SeoLocale, string>>>({});
  const [showPackageApproval, setShowPackageApproval] = useState(false);
  const [packageApproved, setPackageApproved] = useState(false);

  useEffect(() => { if (format === "cinema" && seoChannel !== channelStyle) { setSeoChannel(channelStyle); setPackageApproved(false); } }, [format, channelStyle, seoChannel]);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  const loadCinemaMusic = async (): Promise<Uint8Array | null> => {
    setMusicLoading(true);
    setMusicWarning("");
    try {
      const response = await fetch("/api/videos/music", { cache: "no-store" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (!bytes.length) throw new Error("Faixa vazia");
      setMusicBytes(bytes);
      setMusicTrack({ name: response.headers.get("x-track-name") || "Faixa instrumental", author: response.headers.get("x-track-author") || "Freesound", license: response.headers.get("x-track-license") || "CC0" });
      return bytes;
    } catch {
      setMusicBytes(null);
      setMusicTrack(null);
      setMusicWarning("");
      return null;
    } finally { setMusicLoading(false); }
  };
  const mediaPromptPreviewUrl = useMemo(() => (mediaPromptFile ? URL.createObjectURL(mediaPromptFile) : ""), [mediaPromptFile]);
  const processingSteps = goal === "creative_remix"
    ? (inputMode === "prompt" || inputMode === "media_prompt"
      ? ["Análise do prompt", "Roteiro criativo em 3 atos", "Locução neural", "Busca de cenas B-roll", "Projeto criativo preparado"]
      : ["Extração do vídeo", "Análise e roteiro criativo", "Busca de cenas e efeitos", "Transferência interna do vídeo para renderização", "Renderização com tratamento e assinatura", "Liberação do MP4 final"])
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

  const generateNarration = async (acts: NonNullable<ProcessResult["creative"]>["acts"], voice: "francisca" | "antonio" = "francisca") => {
    const narration = (acts ?? []).map((act) => act.narration?.trim()).filter((line): line is string => Boolean(line)).join("\n\n");
    if (!narration) return;
    setIsGeneratingVoice(true);
    try {
      const response = await fetch("/api/videos/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: narration, voice }) });
      if (!response.ok) {
        let detail = `HTTP ${response.status}`;
        try { const failure = await response.json() as { error?: string }; if (failure.error) detail = failure.error; } catch { /* resposta sem JSON */ }
        throw new Error(detail);
      }
      const audioBlob = await response.blob();
      if (!audioBlob.size) throw new Error("O serviço de voz retornou um áudio vazio.");
      setVoiceProvider(response.headers.get("x-tts-provider") || "voz neural");
      setVoiceUrl((previous) => { if (previous) URL.revokeObjectURL(previous); return URL.createObjectURL(audioBlob); });
    } catch (error) {
      toast.info(`O roteiro foi preparado, mas a locução não ficou disponível: ${error instanceof Error ? error.message : "falha de áudio"}. Você pode tentar novamente.`);
    } finally { setIsGeneratingVoice(false); }
  };

  const requestProcessing = async () => {
    if (!canPrepare) {
      toast.info("Informe um link, selecione um vídeo ou escreva seu comando.");
      return;
    }
    if (inputMode === "file") {
      if (goal !== "creative_remix" || !file) { toast.info("O modo por arquivo está disponível na Remodelagem criativa com assinatura."); return; }
      setIsProcessing(true); setProcessingError(null); setProcessingDiagnostic([]); setProgressStep(4); setRenderProgress(0); setRenderTimeInfo(""); setRenderFinalizing(false); setResult(null); setRenderedUrl(null);
      try {
        const activeMusic = format === "cinema" && audioMode !== "original_only" ? (musicBytes || await loadCinemaMusic()) : null;
        const url = await renderOriginalVideo(file, format, true, signaturePosition, signatureText, (percent, info, finalizing) => { setRenderProgress(percent); if (info) setRenderTimeInfo(info); setRenderFinalizing(Boolean(finalizing)); }, (lines) => setProcessingDiagnostic(lines), { recipeTitle, audioMode, musicBytes: activeMusic, channelStyle });
        setRenderedUrl(url);
        setProgressStep(6);
        toast.success(`Vídeo renderizado com a assinatura ${signatureText.trim() || "CHEQUETTO AI"}.`);
      } catch (error) {
        const message = getVideoErrorMessage(error, "Falha ao renderizar o vídeo.");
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
    setProcessingDiagnostic([]);
    setRenderedUrl(null);
    setVoiceUrl(null);
    setVoiceProvider(null);
    setResult(null);
    setShowHookAnalysis(false);
    try {
      const response = await fetch("/api/videos/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inputMode, goal, format, ...(goal === "creative_remix" ? {} : { duration }), sourceUrl: sourceUrl.trim(), prompt: prompt.trim() }),
      });
      const responseText = await response.text();
      let payload: ProcessResult & { error?: string };
      try { payload = JSON.parse(responseText) as ProcessResult & { error?: string }; }
      catch { throw new Error(`O servidor respondeu HTTP ${response.status} sem um retorno JSON válido: ${responseText.slice(0, 180) || "resposta vazia"}`); }
      if (!response.ok) throw new Error(payload.error || `A preparação do projeto falhou (HTTP ${response.status}).`);
      setResult(payload);
      if (payload.creative?.acts?.length) await generateNarration(payload.creative.acts, "francisca");
      if (goal === "creative_remix" && (inputMode === "prompt" || inputMode === "media_prompt")) {
        const firstBrollUrl = payload.broll?.find((clip) => clip.videoUrl)?.videoUrl ?? null;
        setResult({ ...payload, status: "ready", videoUrl: firstBrollUrl, downloadUrl: null,
          ...(payload.authorship ? { authorship: { ...payload.authorship, renderStatus: "projeto criativo preparado com roteiro, locução e cenas B-roll; o MP4 final ainda não foi renderizado" } } : {}) });
        setProgressStep(processingSteps.length);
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
        const activeMusic = format === "cinema" && audioMode !== "original_only" ? (musicBytes || await loadCinemaMusic()) : null;
        const rendered = await renderOriginalVideo(sourceFile, format, true, signaturePosition, signatureText, (percent, info, finalizing) => { setRenderProgress(percent); if (info) setRenderTimeInfo(info); setRenderFinalizing(Boolean(finalizing)); }, (lines) => setProcessingDiagnostic(lines), { recipeTitle: recipeTitle || payload.extraction?.title || "", audioMode, musicBytes: activeMusic, channelStyle });
        setRenderedUrl(rendered);
        setResult({ ...payload, status: "ready", ...(payload.authorship ? { authorship: { ...payload.authorship, renderStatus: "renderizado no navegador com FFmpeg WebAssembly", watermark: "aplicada durante todo o vídeo", titleCard: "sem cartão de abertura automático" } } : {}) });
        setProgressStep(6);
      } else {
        setProgressStep(processingSteps.length);
      }
      toast.success(goal === "creative_remix" && (inputMode === "prompt" || inputMode === "media_prompt") ? "Projeto criativo preparado com roteiro, locução e cenas." : goal === "creative_remix" ? "Vídeo criativo transformado e assinado está pronto para baixar." : goal === "privacy" ? "Extração concluída. Consulte o relatório sobre os metadados." : "Remodelagem preparada.");
    } catch (error) {
      const message = getVideoErrorMessage(error, "Falha no processamento do vídeo.");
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


  const updateSeoPack = (language: SeoLocale, patch: Partial<SeoPack>) => {
    setSeoPacks((current) => current[language] ? { ...current, [language]: { ...current[language]!, ...patch } } : current);
    setPackageApproved(false);
  };

  const copyPackageField = async (value: string, label: string) => {
    try { await navigator.clipboard.writeText(value); toast.success(label + " copiado."); }
    catch { toast.error("Não foi possível copiar " + label.toLowerCase() + "."); }
  };

  useEffect(() => {
    if (!showPackageApproval || !thumbnailFrames.length) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const previews: Partial<Record<SeoLocale, string>> = {};
      for (const language of ["pt", "en"] as const) {
        const pack = seoPacks[language];
        const frame = thumbnailFrames[selectedFrames[language] ?? 0] ?? thumbnailFrames[0];
        if (!pack || !frame || pack.thumb_texto.trim().split(/\s+/).filter(Boolean).length < 2) continue;
        try { previews[language] = await blobToDataUrl(await createYouTubeThumbnail(frame.dataUrl, pack, seoChannel)); }
        catch (error) { if (!cancelled) toast.error(error instanceof Error ? error.message : "Falha ao atualizar a thumbnail."); }
      }
      if (!cancelled) setThumbnailPreviews(previews);
    }, 220);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [showPackageApproval, thumbnailFrames, selectedFrames, seoPacks, seoChannel]);

  const generateYouTubePackage = async () => {
    if (!renderedUrl) { toast.error("Renderize o vídeo antes de gerar o pacote YouTube."); return; }
    setIsGeneratingPackage(true); setPackageError(""); setPackageApproved(false);
    setPackageProgress("Gerando título e descrição..."); setShowPackageApproval(false);
    setSeoPacks({}); setThumbnailFrames([]); setThumbnailPreviews({});
    try {
      const durationSeconds = await readVideoUrlDuration(renderedUrl);
      const response = await fetch("/api/videos/seo", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idioma: seoLanguage, canal: seoChannel,
          titulo_video: seoSourceTitle.trim(),
          titulo_tiktok: result?.extraction?.title ?? "",
          titulo_receita: recipeTitle.trim(),
          atos: (result?.creative?.acts ?? []).map((act) => ({ titulo: act.title ?? "", tempo: act.time ?? "", narracao: act.narration ?? "", visual: act.visuals ?? "" })),
          duracao: durationSeconds,
        }),
      });
      const payload = await response.json().catch(() => ({})) as Partial<Record<SeoLocale, SeoPack>> & { error?: string };
      if (!response.ok) throw new Error(payload.error || "Não foi possível gerar os textos de SEO.");
      const packs: Partial<Record<SeoLocale, SeoPack>> = {};
      if (seoLanguage !== "en" && payload.pt) packs.pt = payload.pt;
      if (seoLanguage !== "pt" && payload.en) packs.en = payload.en;
      if (!Object.keys(packs).length) throw new Error("A IA não retornou os idiomas solicitados. Tente novamente.");
      setSeoPacks(packs); setPackageProgress("Montando thumbnail...");
      const frames = await captureYouTubeFrames(renderedUrl);
      if (!frames.length) throw new Error("Não foi possível capturar quadros do vídeo para a Superthumbnail.");
      setThumbnailFrames(frames);
      setSelectedFrames(Object.fromEntries(Object.keys(packs).map((language) => [language, 0])) as Partial<Record<SeoLocale, number>>);
      setShowPackageApproval(true); setPackageProgress("");
      toast.success("Pacote YouTube pronto para sua aprovação.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Falha ao gerar o pacote YouTube.";
      setPackageError(message); setPackageProgress(""); toast.error(message);
    } finally { setIsGeneratingPackage(false); }
  };

  const downloadApprovedPackage = async () => {
    if (!renderedUrl || !Object.keys(seoPacks).length || !thumbnailFrames.length) { toast.error("Gere e revise o pacote antes de aprovar."); return; }
    setIsGeneratingPackage(true); setPackageError(""); setPackageProgress("Preparando o vídeo e os arquivos aprovados...");
    try {
      const videoResponse = await fetch(renderedUrl);
      if (!videoResponse.ok) throw new Error("Não foi possível ler o MP4 renderizado.");
      const videoBlob = await videoResponse.blob();
      if (!videoBlob.size) throw new Error("O vídeo renderizado está vazio.");
      const zipModuleUrl = "https://esm.sh/fflate@0.8.2";
      const zipModule = await import(/* @vite-ignore */ zipModuleUrl) as { zipSync: (files: Record<string, Uint8Array>, options?: { level?: number }) => Uint8Array; strToU8: (value: string) => Uint8Array };
      const files: Record<string, Uint8Array> = { "video.mp4": new Uint8Array(await videoBlob.arrayBuffer()) };
      if (voiceUrl && result?.creative?.acts?.some((act) => Boolean(act.narration?.trim()))) {
        const voiceResponse = await fetch(voiceUrl);
        if (!voiceResponse.ok) throw new Error("Não foi possível ler a locução MP3.");
        const voiceBlob = await voiceResponse.blob();
        if (voiceBlob.size) files["locucao.mp3"] = new Uint8Array(await voiceBlob.arrayBuffer());
      }
      for (const language of ["pt", "en"] as const) {
        const pack = seoPacks[language];
        const frame = thumbnailFrames[selectedFrames[language] ?? 0] ?? thumbnailFrames[0];
        if (!pack) continue;
        if (!frame) throw new Error("Selecione um quadro válido para a thumbnail.");
        const thumbnail = await createYouTubeThumbnail(frame.dataUrl, pack, seoChannel);
        if (thumbnail.size >= 2 * 1024 * 1024) throw new Error("A thumbnail " + language.toUpperCase() + " ficou acima de 2 MB. Troque o quadro ou edite o texto.");
        files["youtube/thumbnail-" + language + ".jpg"] = new Uint8Array(await thumbnail.arrayBuffer());
        const textFile = ["TÍTULO", pack.titulo, "", "DESCRIÇÃO", pack.descricao, "", "HASHTAGS", pack.hashtags.join(" "), "", "TAGS", pack.tags.join(", ")].join("\n");
        files["youtube/youtube-" + language + ".txt"] = zipModule.strToU8(textFile);
      }
      setPackageProgress("Compactando ZIP...");
      const zipBytes = zipModule.zipSync(files, { level: 6 });
      downloadBrowserBlob(new Blob([zipBytes as BlobPart], { type: "application/zip" }), "chequetto-pacote-youtube.zip");
      setPackageApproved(true); setPackageProgress(""); toast.success("Pacote aprovado e baixado: chequetto-pacote-youtube.zip");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Falha ao montar o ZIP do YouTube.";
      setPackageError(message); setPackageProgress(""); toast.error(message);
    } finally { setIsGeneratingPackage(false); }
  };

  const downloadSoloThumbnail = async (language: SeoLocale) => {
    if (!packageApproved) { toast.info("Aprove o pacote antes de baixar a thumbnail separadamente."); return; }
    const pack = seoPacks[language];
    const frame = thumbnailFrames[selectedFrames[language] ?? 0] ?? thumbnailFrames[0];
    if (!pack || !frame) return;
    try {
      const blob = await createYouTubeThumbnail(frame.dataUrl, pack, seoChannel);
      if (blob.size >= 2 * 1024 * 1024) throw new Error("A thumbnail ultrapassou 2 MB.");
      downloadBrowserBlob(blob, "thumbnail-" + language + ".jpg");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Falha ao baixar a thumbnail."); }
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
                    <input ref={mediaPromptInputRef} type="file" accept="image/png,image/jpeg,image/webp,video/mp4,video/quicktime,.png,.jpg,.jpeg,.webp,.mp4,.mov" onChange={(event) => { const selected = event.target.files?.[0] ?? null; if (selected && !/^(image\/(png|jpeg|webp)|video\/(mp4|quicktime))$/.test(selected.type)) { toast.error("Use uma imagem PNG, JPG ou WEBP, ou um vídeo MP4/MOV."); return; } setMediaPromptFile(selected); }} className="hidden" />
                    <Upload className="mx-auto mb-3 text-[#d4af37]" size={25} />
                    <p className="text-sm font-medium text-white">Envie uma imagem ou um vídeo</p>
                    <p className="mt-1 text-xs text-slate-500">Imagem: PNG, JPG ou WEBP · Vídeo: MP4 ou MOV</p>
                    <button type="button" onClick={() => mediaPromptInputRef.current?.click()} className="mt-4 rounded-lg bg-[#d4af37] px-4 py-2.5 text-sm font-semibold text-[#171717] transition hover:bg-[#e5c65d]">Selecionar imagem ou vídeo</button>
                    {mediaPromptFile && <div className="mx-auto mt-4 flex max-w-md items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 p-3 text-left"><span className="truncate text-xs text-slate-200">{mediaPromptFile.name}</span><button type="button" aria-label="Remover mídia" onClick={() => { setMediaPromptFile(null); if (mediaPromptInputRef.current) mediaPromptInputRef.current.value = ""; }} className="text-slate-400 hover:text-white"><X size={16} /></button></div>}
                  </div>
                  <div>
                    <label htmlFor="media-creative-prompt" className="mb-2 block text-sm font-medium text-slate-300">Prompt: descreva como deseja transformar a mídia</label>
                    <textarea id="media-creative-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={5} placeholder="Ex.: descreva a ação, o enquadramento e o resultado desejado para a imagem ou vídeo de referência..." className="w-full resize-y rounded-xl border border-white/10 bg-[#0b1118] p-4 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-[#d4af37]/70" />
                    <div className="mt-2 flex flex-wrap gap-2">
                      {[
                        "Receita: Mãos preparando massa italiana artesanal em close-up",
                        "Café gourmet: Preparo artesanal em primeira pessoa (POV)",
                        "Culinária profissional: Cortes precisos e temperos frescos",
                        "Confeitaria: Montagem de sobremesa com finalização detalhada",
                      ].map((suggestion) => (
                        <button key={suggestion} type="button" onClick={() => setPrompt(suggestion)} className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-400 transition hover:border-[#d4af37]/50 hover:text-[#e5c65d]">{suggestion}</button>
                      ))}
                    </div>
                  </div>
                  <p className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2.5 text-xs leading-5 text-amber-100">Entrada de imagem/vídeo e prompt adicionada. A geração multimodal ainda depende da conexão de um provedor compatível; este modo não enviará a mídia nem simulará uma geração enquanto essa integração não estiver ativa.</p>
                </div>
              )}

              {inputMode === "prompt" && (
                <div className="mt-4">
                  <label htmlFor="creative-prompt" className="mb-2 block text-sm font-medium text-slate-300">Descreva a transformação desejada</label>
                  <textarea id="creative-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={5} placeholder={'Ex.: “Mude o tom para mais dramático”, “Adicione uma introdução de suspense” ou “Use cores sóbrias e destaque o tema de negócios”.'} className="w-full resize-y rounded-xl border border-white/10 bg-[#0b1118] p-4 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-[#d4af37]/70" />
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[
                      "Receita: Mãos preparando massa italiana artesanal em close-up",
                      "Café gourmet: Preparo artesanal em primeira pessoa (POV)",
                      "Culinária profissional: Cortes precisos e temperos frescos",
                      "Confeitaria: Montagem de sobremesa com finalização detalhada",
                    ].map((suggestion) => (
                      <button key={suggestion} type="button" onClick={() => setPrompt(suggestion)} className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-400 transition hover:border-[#d4af37]/50 hover:text-[#e5c65d]">{suggestion}</button>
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
                  <p className="text-sm font-semibold text-white">Assinatura fixa Chequetto</p>
                  <p className="mt-1 text-base font-semibold tracking-wide text-white">www.chequetto.online</p>
                  <p className="mt-2 text-xs leading-5 text-slate-400">Assinatura fixa, discreta e centralizada no topo durante todo o vídeo.</p>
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
              {format === "cinema" && <>
        <div className="mt-4 rounded-xl border-2 border-[#d4af37]/50 bg-[#0b1118] p-4">
          <p className="mb-1 text-sm font-bold text-[#f7d978]">SELECIONE O CANAL DA MOLDURA</p>
          <p className="mb-3 text-xs text-slate-300">Escolha uma opção. Ela será aplicada somente ao vídeo Cinema 16:9.</p>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" aria-pressed={channelStyle === "recipes"} onClick={() => setChannelStyle("recipes")} className={`min-h-14 rounded-xl border-2 px-2 py-2 text-xs font-bold transition ${channelStyle === "recipes" ? "border-[#d4af37] bg-[#d4af37]/20 text-[#f7d978] shadow-[0_0_12px_rgba(212,175,55,0.18)]" : "border-white/15 bg-white/[0.03] text-slate-300"}`}>🍕<br/>RECEITAS</button>
            <button type="button" aria-pressed={channelStyle === "birds"} onClick={() => setChannelStyle("birds")} className={`min-h-14 rounded-xl border-2 px-2 py-2 text-xs font-bold transition ${channelStyle === "birds" ? "border-[#d4af37] bg-[#d4af37]/20 text-[#f7d978] shadow-[0_0_12px_rgba(212,175,55,0.18)]" : "border-white/15 bg-white/[0.03] text-slate-300"}`}>🐦<br/>PÁSSAROS</button>
            <button type="button" aria-pressed={channelStyle === "garden"} onClick={() => setChannelStyle("garden")} className={`min-h-14 rounded-xl border-2 px-2 py-2 text-xs font-bold transition ${channelStyle === "garden" ? "border-[#d4af37] bg-[#d4af37]/20 text-[#f7d978] shadow-[0_0_12px_rgba(212,175,55,0.18)]" : "border-white/15 bg-white/[0.03] text-slate-300"}`}>🌱<br/>HORTA</button>
          </div>
          <p className="mt-3 text-center text-xs font-semibold text-[#f7d978]">MOLDURA ATIVA: {channelStyle === "birds" ? "PÁSSAROS" : channelStyle === "garden" ? "HORTA" : "RECEITAS"}</p>
          <div className="mt-3 overflow-hidden rounded-lg border border-[#d4af37]/40 bg-black">
            <img src={channelStyle === "birds" ? "/images/pasaros%20relex.jpg" : channelStyle === "garden" ? "/images/horta.jpg" : "/images/1797054414180.jpg"} alt={"Prévia da moldura " + (channelStyle === "birds" ? "Pássaros" : channelStyle === "garden" ? "Horta" : "Receitas")} className="block aspect-video w-full object-cover" />
            <p className="px-2 py-1 text-center text-[10px] text-slate-300">Prévia da moldura que será aplicada no MP4 Cinema</p>
          </div>
        </div>
        <div className="mt-3 rounded-lg bg-[#0b1118] p-3 text-xs leading-5 text-slate-400">Cinema 16:9: começa diretamente no vídeo enviado e termina com o encerramento de 6 segundos do canal.</div>
        <div className="mt-3 space-y-3">
          {channelStyle === "recipes" && <label className="block text-xs text-slate-300">Título da receita
            <input value={recipeTitle} maxLength={70} onChange={(e) => setRecipeTitle(e.target.value)} placeholder="Ex.: Lasanha de berinjela" className="mt-1 min-h-10 w-full rounded-lg border border-white/10 bg-[#0b1118] px-3 text-sm text-white" />
          </label>}
          <label className="block text-xs text-slate-300">Áudio do vídeo
            <select value={audioMode} onChange={(e) => setAudioMode(e.target.value as typeof audioMode)} className="mt-1 min-h-10 w-full rounded-lg border border-white/10 bg-[#0b1118] px-3 text-sm text-white">
              <option value="original_music">Áudio original + natureza baixinha</option><option value="original_only">Só áudio original</option>
            </select>
          </label>
          {audioMode !== "original_only" && <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0b1118] p-3">
            <div className="min-w-0 text-[11px] text-slate-400">{musicTrack ? <><span className="block truncate text-slate-200">{musicTrack.name}</span><span>{musicTrack.author} · {musicTrack.license}</span></> : musicWarning || "Trilha instrumental CC0"}</div>
            <button type="button" disabled={musicLoading} onClick={() => void loadCinemaMusic()} className="rounded-md border border-[#d4af37]/40 px-3 py-2 text-xs text-[#e5c65d] disabled:opacity-50">{musicLoading ? "Carregando…" : "Trocar música"}</button>
          </div>}
          {musicWarning && <p className="text-[11px] text-amber-200">{musicWarning}</p>}
        </div>
      </>}
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111a24] p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="font-semibold text-white">4. Ajuste de duração</h3>
                <span className="rounded-lg border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 py-1.5 text-sm font-semibold tabular-nums text-[#f7d978]">{formatVideoDuration(duration)}</span>
              </div>
              <input
                type="range"
                disabled={goal === "creative_remix"}
                min={10}
                max={300}
                step={5}
                value={duration}
                onChange={(event) => setDuration(Number(event.target.value))}
                aria-label="Duração desejada"
                className={`h-2 w-full accent-[#d4af37] ${goal === "creative_remix" ? "cursor-not-allowed opacity-40" : "cursor-pointer"}`}
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-500"><span>10 segundos</span><span>5 minutos</span></div>
              {goal === "creative_remix" ? (
                <p className="mt-3 text-xs leading-5 text-[#f7d978]">Bloqueado na remodelagem com assinatura: o vídeo completo será processado do primeiro ao último segundo, mantendo a duração original.</p>
              ) : (
                <p className="mt-3 text-xs leading-5 text-slate-500">Arraste a seta para ajustar a duração desejada nos modos que permitem selecionar um trecho.</p>
              )}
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
              {inputMode === "media_prompt" && mediaPromptFile?.type.startsWith("image/") && mediaPromptPreviewUrl ? <img src={mediaPromptPreviewUrl} alt="Prévia da imagem enviada" className="max-h-[480px] w-full object-contain" /> : renderedUrl || result?.videoUrl || result?.broll?.find((clip) => clip.videoUrl)?.videoUrl || previewUrl || (inputMode === "media_prompt" && mediaPromptPreviewUrl) ? <video src={renderedUrl || result?.videoUrl || result?.broll?.find((clip) => clip.videoUrl)?.videoUrl || previewUrl || mediaPromptPreviewUrl} poster={result?.extraction?.cover ?? undefined} controls playsInline className="max-h-[480px] w-full object-contain" /> : <div className="px-6 text-center"><Film className="mx-auto mb-3 text-slate-600" size={34} /><p className="text-sm text-slate-400">A prévia do vídeo aparecerá aqui</p><p className="mt-1 text-xs text-slate-600">Selecione um arquivo local para visualizar.</p></div>}
            </div>
            <div className="flex flex-col justify-between gap-4">
              <div className="space-y-3 rounded-xl border border-white/10 bg-[#0b1118] p-4 text-sm">
                <SummaryLine label="Entrada" value={inputMode === "link" ? (sourceUrl ? "Link informado" : "Aguardando link") : inputMode === "file" ? (file?.name ?? "Aguardando arquivo") : inputMode === "media_prompt" ? (mediaPromptFile?.name ?? "Aguardando imagem/vídeo") : (prompt ? "Prompt informado" : "Aguardando prompt")} />
                <SummaryLine label="Objetivo" value={goal === "privacy" ? "Limpeza de metadados" : goal === "creative_remix" ? "Remodelagem criativa + assinatura" : "Remodelagem normal"} />
                <SummaryLine label="Formato" value={format === "vertical" ? "Vertical · 9:16" : "Cinema · 16:9"} />
                <SummaryLine label="Duração" value={goal === "creative_remix" ? "Vídeo completo · duração original" : formatVideoDuration(duration)} />
              </div>
              <button type="button" onClick={requestProcessing} disabled={!canPrepare || isProcessing} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-4 py-3 text-sm font-bold text-[#171717] transition hover:bg-[#e5c65d] disabled:cursor-not-allowed disabled:opacity-40">{isProcessing ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-[#171717]/30 border-t-[#171717]" /> Preparando projeto...</> : <><Play size={17} fill="currentColor" /> Preparar projeto de vídeo</>}</button>
              <div className="grid grid-cols-2 gap-2">
                <a href={renderedUrl ? (packageApproved ? renderedUrl : undefined) : result?.downloadUrl || undefined} download="chequetto-video-chequetto.mp4" target="_blank" rel="noreferrer" aria-disabled={renderedUrl ? !packageApproved : !result?.downloadUrl} className={`flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/10 px-3 text-xs ${(renderedUrl ? packageApproved : result?.downloadUrl) ? "text-slate-200 hover:border-[#d4af37]/50 hover:text-[#e5c65d]" : "pointer-events-none text-slate-500"}`}><ArrowDownToLine size={14} /> Baixar só o vídeo</a>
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
              {processingSteps.map((step, index) => <li key={step} className={`flex items-center gap-2 text-xs ${index < progressStep ? "text-emerald-300" : index === progressStep && processingError ? "text-red-300" : index === progressStep ? "text-[#e5c65d]" : "text-slate-500"}`}><span className="grid h-5 w-5 place-items-center rounded-full border border-current">{index < progressStep ? "✓" : index === progressStep && processingError ? "!" : index + 1}</span>{index === 4 && progressStep === 4 && isProcessing && goal === "creative_remix" && !(inputMode === "prompt" || inputMode === "media_prompt") ? `${step} (${renderProgress}%)` : step}</li>)}
            </ol>
            {isProcessing && goal === "creative_remix" && format === "cinema" && <div className="mt-3 space-y-1">
              <div className="flex justify-between text-xs text-slate-300"><span>{renderFinalizing ? "Finalizando arquivo MP4…" : "Renderização Cinema"}</span><span className="tabular-nums">{renderProgress}%</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#d4af37] transition-all" style={{ width: renderProgress + "%" }} /></div>
              {renderTimeInfo && <p className="text-[11px] text-slate-400">{renderTimeInfo}</p>}
              <p className="text-[11px] leading-4 text-slate-500">A renderização acontece no seu aparelho. Vídeos longos podem levar alguns minutos; não feche a aba.</p>
            </div>}
            {processingError && <div role="alert" className="mt-3 rounded-lg border border-red-400/25 bg-red-400/5 p-3 text-xs leading-5 text-red-200"><p className="font-semibold">{processingError}</p>{processingDiagnostic.length > 0 && <div className="mt-3 rounded-lg border border-white/10 bg-black/30 p-3"><div className="mb-2 flex items-center justify-between gap-2"><span className="font-semibold text-slate-300">Últimas 30 linhas do FFmpeg</span><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(`${processingError}\n\n${processingDiagnostic.join("\n")}`); toast.success("Diagnóstico copiado."); } catch { toast.error("Não foi possível copiar o diagnóstico."); } }} className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2 py-1 text-slate-200 hover:bg-white/5"><Copy size={12} /> Copiar</button></div><pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-4 text-slate-300">{processingDiagnostic.join("\n")}</pre></div>}</div>}
          </section>
        )}
        {result && (
          <section className="space-y-4 rounded-2xl border border-white/10 bg-[#111a24] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold text-white">Resultado do processamento</h3><span className="text-xs text-slate-400">{result.provider ? `IA: ${result.provider}` : result.mode === "privacy" ? "Extração TikWM" : "Projeto preparado"}</span></div>
            {result.privacy && <p className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-5 text-amber-100">{result.privacy.message}</p>}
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
                <div className="rounded-xl border border-[#d4af37]/30 bg-[#0b1118] p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h4 className="font-semibold text-white">Locução Neural da Receita</h4><p className="mt-1 text-xs text-slate-500">{voiceProvider ? `Motor de voz: ${voiceProvider}` : isGeneratingVoice ? "Gerando a narração completa..." : "Narração automática do roteiro em português brasileiro."}</p></div><AudioLines className="text-[#d4af37]" size={20} /></div>
                  {voiceUrl ? <audio ref={voiceAudioRef} className="mb-3 w-full" controls preload="metadata" src={voiceUrl} /> : <p className="mb-3 text-xs text-slate-400">{isGeneratingVoice ? "Preparando o áudio dos três atos..." : "A locução ainda não foi gerada."}</p>}
                  <div className="flex flex-wrap gap-2"><button type="button" onClick={() => voiceUrl ? void voiceAudioRef.current?.play() : void generateNarration(result.creative?.acts ?? [], "francisca")} disabled={isGeneratingVoice} className="rounded-lg bg-[#d4af37] px-3 py-2 text-xs font-semibold text-[#171717] disabled:opacity-50">{isGeneratingVoice ? "Gerando locução..." : "Ouvir locução"}</button><a href={voiceUrl ?? undefined} download="chequetto-locucao-receita.mp3" aria-disabled={!voiceUrl} className={`rounded-lg border border-white/15 px-3 py-2 text-xs ${voiceUrl ? "text-slate-200 hover:border-[#d4af37]/50" : "pointer-events-none text-slate-500"}`}>Baixar áudio MP3</a></div>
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

        {renderedUrl && goal === "creative_remix" && (
          <section className="space-y-3 rounded-2xl border border-[#d4af37]/30 bg-[#111a24] p-4 sm:p-5">
            <div><h3 className="flex items-center gap-2 font-semibold text-white"><Package size={18} className="text-[#f7d978]" /> Pacote completo para YouTube</h3><p className="mt-1 text-xs leading-5 text-slate-400">Gere título, descrição, hashtags, tags e Superthumbnail. Revise e edite tudo antes de aprovar o download.</p></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium text-slate-300">Canal do YouTube
                <select value={seoChannel} onChange={(event) => { setSeoChannel(event.target.value as typeof seoChannel); setPackageApproved(false); setShowPackageApproval(false); setSeoPacks({}); setThumbnailFrames([]); setThumbnailPreviews({}); }} disabled={isGeneratingPackage || format === "cinema"} className="mt-1 min-h-11 w-full rounded-lg border border-white/10 bg-[#0b1118] px-3 text-sm text-white"><option value="recipes">Receitas</option><option value="birds">Pássaros</option><option value="garden">Horta</option></select>
              </label>
              <label className="text-xs font-medium text-slate-300">Título/assunto do vídeo (se necessário)
                <input value={seoSourceTitle} onChange={(event) => setSeoSourceTitle(event.target.value)} maxLength={300} placeholder="Ex.: Beija-flor em visita ao jardim" disabled={isGeneratingPackage} className="mt-1 min-h-11 w-full rounded-lg border border-white/10 bg-[#0b1118] px-3 text-sm text-white" />
              </label>
              <label className="text-xs font-medium text-slate-300">Idioma do pacote
                <select value={seoLanguage} onChange={(event) => { setSeoLanguage(event.target.value as SeoLanguage); setPackageApproved(false); setShowPackageApproval(false); setSeoPacks({}); setThumbnailFrames([]); setThumbnailPreviews({}); }} disabled={isGeneratingPackage} className="mt-1 min-h-11 w-full rounded-lg border border-white/10 bg-[#0b1118] px-3 text-sm text-white"><option value="both">Ambos (Português + Inglês)</option><option value="pt">Português</option><option value="en">Inglês</option></select>
              </label>
              <button type="button" onClick={() => void generateYouTubePackage()} disabled={isGeneratingPackage} className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#d4af37] px-4 py-3 text-sm font-bold text-[#171717] hover:bg-[#e5c65d] disabled:opacity-50">{isGeneratingPackage ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/30 border-t-black" /> : <Package size={16} />}{isGeneratingPackage ? "Gerando pacote..." : "GERAR PACOTE COMPLETO"}</button>
            </div>
            {packageProgress && <p className="text-xs font-medium text-[#f7d978]" aria-live="polite">{packageProgress}</p>}
            {packageError && <p role="alert" className="rounded-lg border border-red-400/25 bg-red-400/5 p-3 text-xs text-red-200">{packageError}</p>}
          </section>
        )}
        {showPackageApproval && Object.keys(seoPacks).length > 0 && (
          <section className="space-y-4 rounded-2xl border border-emerald-400/25 bg-[#111a24] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold text-white">Aprovação do pacote YouTube</h3><p className="mt-1 text-xs text-slate-400">Revise e edite cada campo. O ZIP só será criado quando você clicar em “Aprovar e baixar pacote”.</p></div>{packageApproved && <span className="rounded-full border border-emerald-400/30 px-3 py-1 text-xs text-emerald-300">Pacote aprovado</span>}</div>
            {(["pt", "en"] as const).map((language) => {
              const pack = seoPacks[language];
              if (!pack) return null;
              const languageName = language === "pt" ? "Português" : "English";
              const selected = selectedFrames[language] ?? 0;
              return (
                <article key={language} className="space-y-4 rounded-xl border border-white/10 bg-[#0b1118] p-3 sm:p-4">
                  <h4 className="font-semibold text-[#f7d978]">Pacote {languageName}</h4>
                  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.9fr)]">
                    <div className="space-y-3">
                      {thumbnailPreviews[language] ? <img src={thumbnailPreviews[language]} alt={"Prévia da Superthumbnail " + languageName} className="aspect-video w-full rounded-lg border border-white/10 object-cover" /> : <div className="grid aspect-video place-items-center rounded-lg border border-white/10 text-xs text-slate-500">Montando thumbnail...</div>}
                      <div className="flex flex-wrap gap-2">{thumbnailFrames.map((frame, index) => <button key={frame.label} type="button" onClick={() => { setSelectedFrames((current) => ({ ...current, [language]: index })); setPackageApproved(false); }} className={`rounded-lg border px-3 py-2 text-xs ${selected === index ? "border-[#d4af37] bg-[#d4af37]/15 text-[#f7d978]" : "border-white/10 text-slate-300"}`}>Quadro {frame.label}{frame.qualityOk ? "" : " · baixa nitidez"}</button>)}</div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className="text-xs text-slate-300"><span className="flex items-center justify-between gap-1">Texto da thumbnail (2–4 palavras)<button type="button" onClick={() => void copyPackageField(pack.thumb_texto, "Texto da thumbnail")} className="text-[#f7d978]">Copiar</button></span><input value={pack.thumb_texto} maxLength={60} onChange={(event) => updateSeoPack(language, { thumb_texto: event.target.value.split(/\s+/).slice(0, 4).join(" ") })} className="mt-1 min-h-10 w-full rounded-lg border border-white/10 bg-[#111a24] px-3 text-sm text-white" /></label>
                        <label className="text-xs text-slate-300"><span className="flex items-center justify-between gap-1">Palavra em destaque<button type="button" onClick={() => void copyPackageField(pack.thumb_destaque, "Palavra em destaque")} className="text-[#f7d978]">Copiar</button></span><input value={pack.thumb_destaque} maxLength={24} onChange={(event) => updateSeoPack(language, { thumb_destaque: event.target.value.split(/\s+/)[0] ?? "" })} className="mt-1 min-h-10 w-full rounded-lg border border-white/10 bg-[#111a24] px-3 text-sm text-white" /></label>
                      </div>
                      <p className="text-[11px] text-slate-500">A imagem é atualizada automaticamente quando você altera o texto ou troca o quadro.</p>
                      <button type="button" disabled={!packageApproved} onClick={() => void downloadSoloThumbnail(language)} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-300 disabled:cursor-not-allowed disabled:opacity-40"><ImageIcon size={13} className="mr-1 inline" /> Baixar só a thumbnail {language.toUpperCase()}</button>
                    </div>
                    <div className="space-y-3">
                      <div><div className="mb-1 flex items-center justify-between gap-2"><label htmlFor={`seo-title-${language}`} className="text-xs font-medium text-slate-300">Supertítulo</label><button type="button" onClick={() => void copyPackageField(pack.titulo, "Título")} className="text-xs text-[#f7d978]"><Copy size={12} className="mr-1 inline" />Copiar</button></div><input id={`seo-title-${language}`} value={pack.titulo} maxLength={70} onChange={(event) => updateSeoPack(language, { titulo: event.target.value })} className="min-h-10 w-full rounded-lg border border-white/10 bg-[#111a24] px-3 text-sm text-white" /><p className="mt-1 text-right text-[10px] text-slate-500">{pack.titulo.length}/70</p></div>
                      <div><div className="mb-1 flex items-center justify-between gap-2"><label htmlFor={`seo-description-${language}`} className="text-xs font-medium text-slate-300">Superdescrição</label><button type="button" onClick={() => void copyPackageField(pack.descricao, "Descrição")} className="text-xs text-[#f7d978]"><Copy size={12} className="mr-1 inline" />Copiar</button></div><textarea id={`seo-description-${language}`} value={pack.descricao} rows={8} onChange={(event) => updateSeoPack(language, { descricao: event.target.value })} className="w-full rounded-lg border border-white/10 bg-[#111a24] p-3 text-xs leading-5 text-white" /></div>
                      <div><div className="mb-1 flex items-center justify-between gap-2"><label htmlFor={`seo-hashtags-${language}`} className="text-xs font-medium text-slate-300">Hashtags</label><button type="button" onClick={() => void copyPackageField(pack.hashtags.join(" "), "Hashtags")} className="text-xs text-[#f7d978]"><Copy size={12} className="mr-1 inline" />Copiar</button></div><textarea id={`seo-hashtags-${language}`} value={pack.hashtags.join(" ")} rows={2} onChange={(event) => updateSeoPack(language, { hashtags: event.target.value.split(/[\s,]+/).filter(Boolean).slice(0, 8).map((tag) => tag.startsWith("#") ? tag : "#" + tag) })} className="w-full rounded-lg border border-white/10 bg-[#111a24] p-3 text-xs text-white" /></div>
                      <div><div className="mb-1 flex items-center justify-between gap-2"><label htmlFor={`seo-tags-${language}`} className="text-xs font-medium text-slate-300">Tags (separadas por vírgula)</label><button type="button" onClick={() => void copyPackageField(pack.tags.join(", "), "Tags")} className="text-xs text-[#f7d978]"><Copy size={12} className="mr-1 inline" />Copiar</button></div><textarea id={`seo-tags-${language}`} value={pack.tags.join(", ")} rows={3} onChange={(event) => updateSeoPack(language, { tags: event.target.value.split(/[,\n]+/).map((tag) => tag.trim()).filter(Boolean).slice(0, 15) })} className="w-full rounded-lg border border-white/10 bg-[#111a24] p-3 text-xs text-white" /><p className="mt-1 text-right text-[10px] text-slate-500">{pack.tags.join(", ").length}/499 caracteres</p></div>
                    </div>
                  </div>
                </article>
              );
            })}
            {packageProgress && <p className="text-xs font-medium text-[#f7d978]" aria-live="polite">{packageProgress}</p>}
            {packageError && <p role="alert" className="rounded-lg border border-red-400/25 bg-red-400/5 p-3 text-xs text-red-200">{packageError}</p>}
            <button type="button" onClick={() => void downloadApprovedPackage()} disabled={isGeneratingPackage || !Object.keys(seoPacks).length} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-4 py-3 text-sm font-bold text-[#171717] hover:bg-[#e5c65d] disabled:opacity-50">{isGeneratingPackage ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/30 border-t-black" /> : <Check size={16} />}{isGeneratingPackage ? (packageProgress || "Preparando pacote...") : packageApproved ? "Baixar pacote novamente" : "Aprovar e baixar pacote"}</button>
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
          <span>Chequetto AI · Super Modelador de Vídeos <span className="ml-1 text-[10px] text-slate-500">v-2026-12-12c</span></span>
          <span className="flex items-center gap-1"><Check size={13} className="text-[#d4af37]" /> Seus arquivos locais permanecem no navegador até o envio.</span>
        </footer>
      </div>
    </main>
  );
}


async function readVideoDuration(source: File): Promise<number> {
  const objectUrl = URL.createObjectURL(source);
  try {
    return await new Promise<number>((resolve, reject) => {
      const video = document.createElement("video");
      let timeoutId: number | undefined;
      const cleanup = () => {
        if (timeoutId !== undefined) window.clearTimeout(timeoutId);
        video.removeEventListener("loadedmetadata", onLoaded);
        video.removeEventListener("error", onError);
        video.removeAttribute("src");
        video.load();
      };
      const onLoaded = () => {
        const duration = video.duration;
        cleanup();
        if (Number.isFinite(duration) && duration > 0) resolve(duration);
        else reject(new Error("Não foi possível identificar a duração original do vídeo."));
      };
      const onError = () => {
        cleanup();
        reject(new Error("O navegador não conseguiu ler a duração do vídeo. Tente um arquivo MP4 compatível."));
      };
      timeoutId = window.setTimeout(() => {
        cleanup();
        reject(new Error("A leitura da duração do vídeo demorou demais. Tente novamente com um MP4."));
      }, 30000);
      video.preload = "metadata";
      video.muted = true;
      video.addEventListener("loadedmetadata", onLoaded, { once: true });
      video.addEventListener("error", onError, { once: true });
      video.src = objectUrl;
      video.load();
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function renderOriginalVideo(source: File, outputFormat: OutputFormat, creative = false, signaturePosition: "top-left" | "top-right" | "bottom-left" | "bottom-right" = "bottom-right", signatureText = "CHEQUETTO AI", onProgress?: (percent: number, info?: string, finalizing?: boolean) => void, onDiagnostic?: (lines: string[]) => void, options?: { recipeTitle?: string; introVideo?: File | null; outroVideo?: File | null; audioMode?: "original_music" | "music_only" | "original_only"; musicBytes?: Uint8Array | null; channelStyle?: "recipes" | "birds" | "garden" }): Promise<string> {
  type FF = {
    on(event: "log", callback: (event: { message: string; type: string }) => void): void;
    on(event: "progress", callback: (event: { progress: number }) => void): void;
    load(options: { coreURL: string; wasmURL: string; classWorkerURL: string }): Promise<boolean>;
    writeFile(name: string, data: Uint8Array): Promise<void>;
    exec(args: string[]): Promise<number>;
    readFile(name: string): Promise<Uint8Array>;
    terminate(): void;
  };
  // As imagens de overlay ficam em loop; limitar a saída à duração da fonte é obrigatório.
  const isCinema = outputFormat === "cinema";
  const sourceDuration = await readVideoDuration(source);
  const introDuration = isCinema && options?.introVideo ? await readVideoDuration(options.introVideo) : 0;
  const outroDuration = isCinema ? 6 : 0;
  const totalDuration = sourceDuration + introDuration + outroDuration;

  const ffModuleUrl = "https://esm.sh/@ffmpeg/ffmpeg@0.12.10";
  const ffModule = await import(/* @vite-ignore */ ffModuleUrl) as { FFmpeg: new () => FF };
  const ff = new ffModule.FFmpeg();
  const ffmpegLogs: string[] = [];
  const renderStartedAt = performance.now();
  const clock = (value: number) => {
    const seconds = Math.max(0, Math.floor(value));
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  };
  ff.on("progress", ({ progress }) => { if (!isCinema) onProgress?.(Math.min(99, Math.max(1, Math.round(progress * 100)))); });
  ff.on("log", ({ message }) => {
    if (!message) return;
    ffmpegLogs.push(message);
    if (ffmpegLogs.length > 30) ffmpegLogs.shift();
    onDiagnostic?.([...ffmpegLogs]);
    if (isCinema) {
      const match = message.match(/time=(\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)/);
      if (match) {
        const current = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
        const elapsed = (performance.now() - renderStartedAt) / 1000;
        const remaining = current > 0 ? elapsed * Math.max(0, totalDuration - current) / current : 0;
        onProgress?.(Math.min(99, Math.max(1, Math.floor(current / totalDuration * 100))),
          clock(current) + " de " + clock(totalDuration) + " s · decorrido " + clock(elapsed) + " · restante ~" + clock(remaining));
      }
    }
  });
  // Use URLs HTTPS diretas: importar o core por blob: dentro do worker pode falhar
  // em navegadores móveis/CSP. O core ESM é servido com CORS pelo unpkg.
  const hasSimd = WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]));
  const core = hasSimd
    ? "https://unpkg.com/@ffmpeg/core@0.12.10/dist/esm"
    : "https://unpkg.com/@ffmpeg/core@0.12.0/dist/esm";
  const width = outputFormat === "vertical" ? 540 : 960;
  const height = outputFormat === "vertical" ? 960 : 540;
  const makeCinemaFrameOverlay = async () => {
    const image = new Image();
    image.src = options?.channelStyle === "birds" ? "/images/pasaros%20relex.jpg" : options?.channelStyle === "garden" ? "/images/horta.jpg" : "/images/1797054414180.jpg";
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Não foi possível carregar a moldura Chequetto. Confira se a imagem está disponível em /public/images."));
    });
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Não foi possível preparar a moldura Cinema.");
    // Moldura oficial em canvas 960×540, preservada inteira e sem recorte.
    ctx.drawImage(image, 0, 0, 960, 540);
    // Abertura central oficial: 354×540, na posição x=307.
    ctx.clearRect(307, 0, 354, 540);
    // O texto promocional é redesenhado em uma camada própria para pulsar
    // sem duplicação e sempre dentro do painel direito (fora do vídeo central).
    ctx.clearRect(668, 392, 292, 145);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Falha ao gerar a moldura transparente.")), "image/png"));
    return new Uint8Array(await blob.arrayBuffer());
  };

  const makeCinemaPhraseFrames = async () => {
    const image = new Image();
    image.src = "/images/1797054414180.jpg";
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Não foi possível carregar a frase da moldura Cinema."));
    });
    const frames: Uint8Array[] = [];
    // Pulso de 100% a 170% (expansão máxima de 70%), com o bloco completo:
    // frase "Faça suas receitas..." e faixa "Reinvente seu paladar!".
    // A caixa de 290×145 fica inteiramente no painel direito, sem alcançar o vídeo.
    const scales = [1, 1.12, 1.28, 1.45, 1.6, 1.7, 1.6, 1.45, 1.28, 1.12];
    for (let index = 0; index < scales.length; index++) {
      const canvas = document.createElement("canvas");
      canvas.width = 290;
      canvas.height = 145;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Não foi possível preparar o brilho da frase.");
      ctx.save();
      ctx.translate(145, 72.5);
      ctx.scale(scales[index]!, scales[index]!);
      ctx.drawImage(image, 930, 550, 390, 190, -85, -41.5, 170, 83);
      ctx.restore();
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Falha ao gerar o pulso da frase.")), "image/png"));
      frames.push(new Uint8Array(await blob.arrayBuffer()));
    }
    return frames;
  };

  const makeCinemaCardFrames = async (kind: "outro") => {
    const frames: Uint8Array[] = [];
    const scales = [0.96, 1, 1.04, 1];
    for (let index = 0; index < scales.length; index++) {
      const canvas = document.createElement("canvas"); canvas.width = 316; canvas.height = 540;
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Não foi possível preparar o cartão Cinema.");
      const gradient = ctx.createLinearGradient(0, 0, 316, 540);
      gradient.addColorStop(0, "#080b10"); gradient.addColorStop(0.55, "#17140d"); gradient.addColorStop(1, "#05070b");
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, 316, 540);
      ctx.strokeStyle = "rgba(212,175,55,.4)"; ctx.lineWidth = 2; ctx.strokeRect(14, 14, 288, 512);
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#F7D978";
      ctx.shadowColor = "rgba(247,217,120,.7)"; ctx.shadowBlur = 14; ctx.font = "700 25px Arial"; ctx.fillText("CHEQUETTO", 158, 76);
      ctx.shadowBlur = 0; ctx.save(); ctx.translate(158, 275); ctx.scale(scales[index]!, scales[index]!);
      {
        const outroTitle = options?.channelStyle === "birds" ? "Gostou dos cantos?" : options?.channelStyle === "garden" ? "Gostou das dicas?" : "Gostou da receita?";
        const outroLine = options?.channelStyle === "birds" ? "Mais natureza e relaxamento" : options?.channelStyle === "garden" ? "Cultive com a Chequetto" : "Aprenda passo a passo";
        const outroUrl = options?.channelStyle === "birds" ? "www.chequetto.online/passaros" : options?.channelStyle === "garden" ? "www.chequetto.online/horta" : "www.chequetto.online/receitas";
        const outroFollow = options?.channelStyle === "birds" ? "Siga para mais pássaros" : options?.channelStyle === "garden" ? "Siga para mais dicas" : "Siga para mais receitas";
        ctx.fillStyle = "#FFFFFF"; ctx.font = "700 27px Arial"; ctx.fillText(outroTitle, 0, -54, 280);
        ctx.shadowColor = "rgba(247,217,120,.95)"; ctx.shadowBlur = 14; ctx.fillStyle = "#F7D978"; ctx.font = "700 23px Arial";
        ctx.fillText(outroLine, 0, 2, 280); ctx.fillText("com a IA Chequetto", 0, 36, 280);
        ctx.restore(); ctx.shadowBlur = 0; ctx.fillStyle = "#D4AF37"; ctx.font = "600 15px Arial";
        ctx.fillText(outroUrl, 158, 446); ctx.fillStyle = "#FFFFFF"; ctx.fillText(outroFollow, 158, 478);
      }
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Falha ao gerar cartão.")), "image/png"));
      frames.push(new Uint8Array(await blob.arrayBuffer()));
    }
    return frames;
  };

  const makeOverlay = async () => {
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Não foi possível preparar a assinatura visual.");
    const boxW = width * 0.48, boxH = height * 0.052;
    const x = (width - boxW) / 2, y = height * 0.012;
    const radius = Math.min(boxH * 0.28, width * 0.012);
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = Math.max(4, width * 0.008);
    ctx.beginPath(); ctx.roundRect(x, y, boxW, boxH, radius);
    ctx.fillStyle = "rgba(7,12,19,.45)"; ctx.fill(); ctx.restore();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,.65)"; ctx.shadowBlur = Math.max(2, width * 0.004);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 " + Math.round(width * 0.022) + "px Arial, sans-serif";
    ctx.fillText(signatureText, width / 2, y + boxH / 2, boxW * 0.94);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Falha ao gerar a arte da assinatura.")), "image/png"));
    return new Uint8Array(await blob.arrayBuffer());
  };
  try {
    const coreURL = core + "/ffmpeg-core.js";
    const wasmURL = core + "/ffmpeg-core.wasm";
    const classWorkerURL = new URL("/ffmpeg/worker.js", window.location.origin).href;
    await ff.load({ coreURL, wasmURL, classWorkerURL });
    const inputName = source.name.toLowerCase().endsWith(".mov") ? "input.mov" : "input.mp4";
    const [inputBytes, signatureBytes, frameBytes, phraseFrames, outroFrames] = await Promise.all([
      source.arrayBuffer().then((value) => new Uint8Array(value)),
      makeOverlay(),
      isCinema ? makeCinemaFrameOverlay() : Promise.resolve(null),
      isCinema && (!options?.channelStyle || options.channelStyle === "recipes") ? makeCinemaPhraseFrames() : Promise.resolve([] as Uint8Array[]),
      isCinema ? makeCinemaCardFrames("outro") : Promise.resolve([] as Uint8Array[]),
    ]);
    await ff.writeFile(inputName, inputBytes);
    if (signatureBytes) await ff.writeFile("signature.png", signatureBytes);
    if (frameBytes) await ff.writeFile("cinema-frame.png", frameBytes);
    for (let index = 0; index < phraseFrames.length; index++) await ff.writeFile("cinema-phrase-" + index + ".png", phraseFrames[index]!);
    for (let index = 0; index < outroFrames.length; index++) await ff.writeFile("cinema-outro-" + index + ".png", outroFrames[index]!);

    // Stable vertical graph: even dimensions, explicit pixel formats,
    // and no per-frame scaling/equalizer filters in FFmpeg WASM.
    // The eq filter expands into LUT stages; animated scaling can trigger
    // implicit pad/format negotiation on mobile decoders.
    const verticalGraph =
      "[0:v]scale=" + width + ":" + height +
      ":force_original_aspect_ratio=increase:force_divisible_by=2,crop=" + width + ":" + height +
      ",setsar=1,format=yuv420p[base];" +
      "[1:v]format=yuva420p[signature];[base][signature]overlay=x=0:y=0:shortest=1:format=yuv420,format=yuv420p[outv]";
    let ffmpegArgs: string[];
    let graph = verticalGraph;
    if (!isCinema) {
      ffmpegArgs = ["-hide_banner", "-y", "-i", inputName, "-loop", "1", "-framerate", "30", "-i", "signature.png"];
      ffmpegArgs.push("-filter_complex_threads", "1", "-filter_complex", verticalGraph, "-map", "[outv]", "-map", "0:a?", "-t", sourceDuration.toFixed(6),
        "-c:v", "libx264", "-preset", "ultrafast", "-threads", "1", "-crf", "25", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-map_metadata", "-1",
        "-metadata", "title=Video Mastered by Chequetto AI", "-metadata", "artist=Sandro · Chequetto AI",
        "-metadata", "publisher=www.chequetto.online", "-metadata", "comment=https://www.chequetto.online",
        "-metadata", "encoder=Chequetto AI", "-metadata", "creation_time=" + new Date().toISOString(), "-movflags", "+faststart", "chequetto-assinado.mp4");
    } else {
      let nextInput = 1, introInput = -1, outroInput = -1, frameInput = -1, signatureInput = -1, musicInput = -1;
      const args = ["-hide_banner", "-y", "-i", inputName];
      if (options?.introVideo) {
        introInput = nextInput++;
        const name = options.introVideo.name.toLowerCase().endsWith(".mov") ? "cinema-intro.mov" : "cinema-intro.mp4";
        await ff.writeFile(name, new Uint8Array(await options.introVideo.arrayBuffer())); args.push("-i", name);
      }
      if (options?.outroVideo) {
        outroInput = nextInput++;
        const name = options.outroVideo.name.toLowerCase().endsWith(".mov") ? "cinema-outro.mov" : "cinema-outro.mp4";
        await ff.writeFile(name, new Uint8Array(await options.outroVideo.arrayBuffer())); args.push("-i", name);
      }
      frameInput = nextInput++; args.push("-i", "cinema-frame.png");
      signatureInput = nextInput++; args.push("-loop", "1", "-framerate", "30", "-i", "signature.png");
      const phraseInputs: number[] = [];
      for (let i = 0; i < phraseFrames.length; i++) { phraseInputs.push(nextInput++); args.push("-i", "cinema-phrase-" + i + ".png"); }
      const outroCardInputs: number[] = [];
      for (let i = 0; i < outroFrames.length; i++) { outroCardInputs.push(nextInput++); args.push("-i", "cinema-outro-" + i + ".png"); }
      if (options?.audioMode !== "original_only" && options?.musicBytes?.length) {
        musicInput = nextInput++; await ff.writeFile("music.mp3", options.musicBytes); args.push("-stream_loop", "-1", "-i", "music.mp3");
      }
      const filters: string[] = [];
      const addCard = (inputs: number[], prefix: string, duration: number) => {
        filters.push("color=c=#090b10:s=354x540:r=30:d=" + duration + ",format=yuv420p[" + prefix + "bg]");
        let current = prefix + "bg";
        inputs.forEach((input, i) => {
          const label = prefix + "png" + i, output = prefix + "frame" + i;
          const start = (i * duration / inputs.length).toFixed(3), end = ((i + 1) * duration / inputs.length).toFixed(3);
          filters.push("[" + input + ":v]format=yuva420p,loop=loop=-1:size=1:start=0,setpts=N/30/TB[" + label + "]");
          filters.push("[" + current + "][" + label + "]overlay=x=0:y=0:format=yuv420:enable='between(t," + start + "," + end + ")'[" + output + "]");
          current = output;
        });
        filters.push("[" + current + "]trim=duration=" + duration + ",setpts=PTS-STARTPTS,fps=30,setsar=1,format=yuv420p,fade=t=in:st=0:d=0.6[" + prefix + "v]");
        filters.push("anullsrc=r=44100:cl=stereo:d=" + duration + ",aformat=sample_rates=44100:channel_layouts=stereo,asetpts=PTS-STARTPTS[" + prefix + "a]");
      };
      if (introInput >= 0) {
        filters.push("[" + introInput + ":v]fps=30,scale=354:540:force_original_aspect_ratio=increase:flags=fast_bilinear,crop=354:540,setsar=1,format=yuv420p,trim=duration=" + introDuration + ",setpts=PTS-STARTPTS,fade=t=in:st=0:d=0.6[introv]");
        filters.push("[" + introInput + ":a]aresample=44100,aformat=sample_rates=44100:channel_layouts=stereo,atrim=duration=" + introDuration + ",asetpts=PTS-STARTPTS[introa]");
      }
      filters.push("[0:v]fps=30,scale=354:540:force_original_aspect_ratio=increase:flags=fast_bilinear,crop=354:540,setsar=1,format=yuv420p,trim=duration=" + sourceDuration + ",setpts=PTS-STARTPTS[recipev]");
      filters.push("[0:a]aresample=44100,aformat=sample_rates=44100:channel_layouts=stereo,atrim=duration=" + sourceDuration + ",asetpts=PTS-STARTPTS[recipea]");
      if (outroInput >= 0) {
        filters.push("[" + outroInput + ":v]fps=30,scale=354:540:force_original_aspect_ratio=increase:flags=fast_bilinear,crop=354:540,setsar=1,format=yuv420p,trim=duration=" + outroDuration + ",setpts=PTS-STARTPTS[outrov]");
        filters.push("[" + outroInput + ":a]aresample=44100,aformat=sample_rates=44100:channel_layouts=stereo,atrim=duration=" + outroDuration + ",asetpts=PTS-STARTPTS[outroa]");
      } else addCard(outroCardInputs, "outro", outroDuration);
      const sequence = introInput >= 0
        ? "[introv][introa][recipev][recipea][outrov][outroa]concat=n=3:v=1:a=1[concatv][concata]"
        : "[recipev][recipea][outrov][outroa]concat=n=2:v=1:a=1[concatv][concata]";
      filters.push(sequence);
      filters.push("color=c=black:s=960x540:r=30:d=" + totalDuration + ",format=yuv420p[canvas]");
      filters.push("[concatv]fps=30,setsar=1,format=yuv420p[scaled];[canvas][scaled]overlay=x=307:y=0:shortest=1:format=yuv420[video]");
      filters.push("[" + frameInput + ":v]format=yuva420p,loop=loop=-1:size=1:start=0,setpts=N/30/TB[frame]");
      filters.push("[video][frame]overlay=x=0:y=0:shortest=1:format=yuv420[framed]");
      filters.push("[" + signatureInput + ":v]format=yuva420p[cinemaSignature];[framed][cinemaSignature]overlay=x=0:y=0:shortest=1:format=yuv420[signed]");
      phraseInputs.forEach((input, i) => filters.push("[" + input + ":v]format=yuva420p,loop=loop=-1:size=1:start=0,setpts=N/30/TB[phrase" + i + "]"));
      let phraseCurrent = "signed";
      phraseInputs.forEach((input, i) => {
        const start = (i * 0.3).toFixed(1), end = ((i + 1) * 0.3).toFixed(1);
        const output = i === phraseInputs.length - 1 ? "faded" : "phrasepass" + i;
        filters.push("[" + phraseCurrent + "][phrase" + i + "]overlay=x=669:y=392:shortest=1:format=yuv420:enable='between(mod(t\\,3)\\," + start + "\\," + end + ")'[" + output + "]");
        phraseCurrent = output;
      });
      filters.push("[" + phraseCurrent + "]format=yuv420p[outv]");
      const audioGraph = options?.audioMode !== "original_only" && musicInput >= 0
        ? "[concata]anull[originalaudio];[" + musicInput + ":a]volume=0.07,afade=t=in:st=0:d=1.5,afade=t=out:st=" + Math.max(0,totalDuration-2) + ":d=2,atrim=duration=" + totalDuration + "[musiclow];[originalaudio][musiclow]amix=inputs=2:duration=first:normalize=0,atrim=duration=" + totalDuration + ",aformat=sample_rates=44100:channel_layouts=stereo[outa]"
        : "[concata]anull,atrim=duration=" + totalDuration + ",aformat=sample_rates=44100:channel_layouts=stereo[outa]";
      args.push("-filter_complex_threads", "1", "-filter_complex", filters.join(";") + ";" + audioGraph, "-map", "[outv]", "-map", "[outa]", "-t", totalDuration.toFixed(3),
        "-c:v", "libx264", "-preset", "ultrafast", "-threads", "1", "-crf", "25", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-map_metadata", "-1",
        "-metadata", "title=Video Mastered by Chequetto AI", "-metadata", "artist=Sandro · Chequetto AI",
        "-metadata", "publisher=www.chequetto.online", "-metadata", "comment=https://www.chequetto.online",
        "-metadata", "encoder=Chequetto AI", "-metadata", "creation_time=" + new Date().toISOString(),
        "-movflags", "+faststart", "chequetto-assinado.mp4");
      ffmpegArgs = args;
    }
    const exit = await ff.exec(ffmpegArgs);
    if (exit !== 0) {
      const diagnostic = ffmpegLogs.slice(-30).join("\n");
      throw new Error("O FFmpeg encerrou a renderização com erro." + (diagnostic ? " Consulte as últimas 30 linhas do log abaixo." : " Tente um MP4/MOV menor ou com codec H.264."));
    }
    onProgress?.(99, "Finalizando arquivo MP4…", true);
    const output = await ff.readFile("chequetto-assinado.mp4");
    if (!output.byteLength) throw new Error("A renderização terminou sem gerar um arquivo MP4 válido.");
    onProgress?.(100, "Arquivo MP4 finalizado.", false);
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
function getVideoErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error.trim()) return error;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

function formatVideoDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0
    ? `${minutes}m ${String(seconds).padStart(2, "0")}s`
    : `${seconds}s`;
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


async function readVideoUrlDuration(url: string): Promise<number> {
  return await new Promise<number>((resolve, reject) => {
    const video = document.createElement("video");
    let timeout: number | undefined;
    const cleanup = () => { if (timeout !== undefined) window.clearTimeout(timeout); video.removeEventListener("loadedmetadata", onLoaded); video.removeEventListener("error", onError); video.removeAttribute("src"); video.load(); };
    const onLoaded = () => { const duration = video.duration; cleanup(); if (Number.isFinite(duration) && duration > 0) resolve(duration); else reject(new Error("Não foi possível ler a duração do vídeo renderizado.")); };
    const onError = () => { cleanup(); reject(new Error("O navegador não conseguiu abrir o MP4 renderizado para análise.")); };
    timeout = window.setTimeout(() => { cleanup(); reject(new Error("A leitura da duração do vídeo excedeu o tempo limite.")); }, 30000);
    video.preload = "metadata"; video.muted = true; video.addEventListener("loadedmetadata", onLoaded, { once: true }); video.addEventListener("error", onError, { once: true }); video.src = url; video.load();
  });
}

async function captureYouTubeFrames(url: string): Promise<VideoFrame[]> {
  const video = document.createElement("video");
  video.preload = "auto"; video.muted = true; video.playsInline = true; video.src = url;
  const waitFor = (eventName: "loadedmetadata" | "seeked" | "loadeddata") => new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => { video.removeEventListener(eventName, onReady); reject(new Error("O vídeo demorou para disponibilizar os quadros da thumbnail.")); }, 20000);
    const onReady = () => { window.clearTimeout(timeout); resolve(); };
    video.addEventListener(eventName, onReady, { once: true });
  });
  try {
    if (video.readyState < 1) await waitFor("loadedmetadata");
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) throw new Error("A duração do vídeo não está disponível.");
    const candidates: VideoFrame[] = [];
    for (const ratio of [0.2, 0.5, 0.75]) {
      const seek = waitFor("seeked");
      video.currentTime = Math.max(0, Math.min(duration - 0.08, duration * ratio));
      await seek;
      if (video.readyState < 2) await waitFor("loadeddata");
      const canvas = document.createElement("canvas"); canvas.width = 1280; canvas.height = 720;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("Não foi possível analisar os quadros do vídeo.");
      const sw = video.videoWidth, sh = video.videoHeight;
      if (!sw || !sh) continue;
      const scale = Math.max(1280 / sw, 720 / sh), cw = 1280 / scale, ch = 720 / scale;
      context.drawImage(video, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, 1280, 720);
      const sample = document.createElement("canvas"); sample.width = 160; sample.height = 90;
      const sampleContext = sample.getContext("2d", { willReadFrequently: true });
      if (!sampleContext) continue;
      sampleContext.drawImage(canvas, 0, 0, 160, 90);
      const pixels = sampleContext.getImageData(0, 0, 160, 90).data, lum = new Float32Array(160 * 90);
      let brightness = 0;
      for (let i = 0, p = 0; i < pixels.length; i += 4, p++) { const value = 0.2126 * pixels[i]! + 0.7152 * pixels[i + 1]! + 0.0722 * pixels[i + 2]!; lum[p] = value; brightness += value; }
      brightness /= lum.length;
      let total = 0, squared = 0, count = 0;
      for (let y = 1; y < 89; y++) for (let x = 1; x < 159; x++) { const i = y * 160 + x; const lap = 4 * lum[i]! - lum[i - 1]! - lum[i + 1]! - lum[i - 160]! - lum[i + 160]!; total += lap; squared += lap * lap; count++; }
      const mean = total / Math.max(1, count), sharpness = squared / Math.max(1, count) - mean * mean;
      candidates.push({ label: Math.round(ratio * 100) + "%", dataUrl: canvas.toDataURL("image/jpeg", 0.86), score: sharpness, qualityOk: brightness >= 22 && brightness <= 238 && sharpness >= 3.5 });
    }
    const preferred = candidates.filter((frame) => frame.qualityOk).sort((a, b) => b.score - a.score);
    const fallback = candidates.filter((frame) => !frame.qualityOk).sort((a, b) => b.score - a.score);
    return [...preferred, ...fallback].slice(0, 3);
  } finally { video.pause(); video.removeAttribute("src"); video.load(); }
}

async function createYouTubeThumbnail(frameDataUrl: string, pack: SeoPack, channel: "recipes" | "birds" | "garden"): Promise<Blob> {
  const image = new Image(); image.src = frameDataUrl;
  await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Não foi possível carregar o quadro escolhido para a thumbnail.")); });
  const canvas = document.createElement("canvas"); canvas.width = 1280; canvas.height = 720;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível montar a Superthumbnail.");
  ctx.filter = "contrast(1.12) saturate(1.18)"; ctx.drawImage(image, 0, 0, 1280, 720); ctx.filter = "none";
  const gradient = ctx.createLinearGradient(0, 0, 1040, 0);
  gradient.addColorStop(0, "rgba(0,0,0,.94)"); gradient.addColorStop(0.48, "rgba(0,0,0,.76)"); gradient.addColorStop(0.78, "rgba(0,0,0,.16)"); gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1280, 720);
  const color = channel === "birds" ? "#5EEAD4" : channel === "garden" ? "#84CC16" : "#F7D978";
  const words = pack.thumb_texto.trim().split(/\s+/).filter(Boolean).slice(0, 4);
  if (words.length < 2) throw new Error("O texto da thumbnail precisa ter pelo menos duas palavras.");
  const lines = words.length > 2 ? [words.slice(0, 2), words.slice(2)] : [words];
  let fontSize = lines.length > 1 ? 116 : 138;
  ctx.font = '900 ' + fontSize + 'px Impact, "Arial Black", sans-serif';
  while (fontSize > 72 && lines.some((line) => line.reduce((sum, word) => sum + ctx.measureText(word).width + 18, -18) > 1050)) { fontSize -= 4; ctx.font = '900 ' + fontSize + 'px Impact, "Arial Black", sans-serif'; }
  ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.lineJoin = "round"; ctx.lineWidth = 15; ctx.strokeStyle = "rgba(0,0,0,.96)"; ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 8;
  const lineHeight = fontSize * 1.18, startY = 360 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, lineIndex) => { let x = 72; const y = startY + lineIndex * lineHeight; line.forEach((word) => { ctx.strokeText(word, x, y); ctx.fillStyle = word.toLocaleLowerCase() === pack.thumb_destaque.trim().toLocaleLowerCase() ? color : "#FFFFFF"; ctx.fillText(word, x, y); x += ctx.measureText(word).width + fontSize * 0.16; }); });
  ctx.shadowBlur = 0; ctx.font = "700 24px Arial, sans-serif";
  const label = "chequetto.online", badgeWidth = ctx.measureText(label).width + 34;
  ctx.fillStyle = "rgba(0,0,0,.62)"; ctx.beginPath(); ctx.roundRect(1280 - badgeWidth - 34, 658, badgeWidth, 38, 12); ctx.fill();
  ctx.fillStyle = "#FFFFFF"; ctx.textAlign = "center"; ctx.fillText(label, 1280 - badgeWidth / 2 - 34, 677);
  for (const quality of [0.9, 0.84, 0.78, 0.72, 0.66, 0.6]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size < 2 * 1024 * 1024) return blob;
  }
  throw new Error("Não foi possível comprimir a thumbnail para menos de 2 MB.");
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("Não foi possível preparar a prévia da thumbnail.")); reader.readAsDataURL(blob); });
}

function downloadBrowserBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob), anchor = document.createElement("a");
  anchor.href = url; anchor.download = filename; document.body.appendChild(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
