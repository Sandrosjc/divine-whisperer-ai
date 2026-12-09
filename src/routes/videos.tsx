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

type InputMode = "link" | "file" | "prompt";
type Goal = "privacy" | "remix";
type OutputFormat = "vertical" | "cinema";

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
  const [duration, setDuration] = useState(60);
  const [sourceUrl, setSourceUrl] = useState("");
  const [prompt, setPrompt] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);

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

  const canPrepare = inputMode === "link" ? sourceUrl.trim().length > 0 : inputMode === "file" ? !!file : prompt.trim().length > 0;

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

  const requestProcessing = () => {
    if (!canPrepare) {
      toast.info("Informe um link, selecione um vídeo ou escreva seu comando.");
      return;
    }
    toast.info("A interface está pronta. O serviço seguro de processamento de vídeo ainda precisa ser conectado no servidor.");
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
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <ModeButton active={inputMode === "link"} onClick={() => setInputMode("link")} icon={<Link2 size={18} />} title="Remodelar com Link" description="TikTok, Reels ou Shorts" />
                <ModeButton active={inputMode === "file"} onClick={() => setInputMode("file")} icon={<FileVideo size={18} />} title="Remodelar com Arquivo" description="MP4 ou MOV do dispositivo" />
                <ModeButton active={inputMode === "prompt"} onClick={() => setInputMode("prompt")} icon={<MessageSquareText size={18} />} title="Remodelar com Prompt" description="Comando criativo ou técnico" />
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

              {inputMode === "prompt" && (
                <div className="mt-4">
                  <label htmlFor="creative-prompt" className="mb-2 block text-sm font-medium text-slate-300">Descreva a transformação desejada</label>
                  <textarea id="creative-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={5} placeholder={'Ex.: “Mude o tom para mais dramático”, “Adicione uma introdução de suspense” ou “Use cores sóbrias e destaque o tema de negócios”.'} className="w-full resize-y rounded-xl border border-white/10 bg-[#0b1118] p-4 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-[#d4af37]/70" />
                  <div className="mt-2 flex flex-wrap gap-2">
                    {["Tom mais dramático", "Introdução de suspense", "Estilo negócios"].map((suggestion) => (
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
                <ChoiceCard active={goal === "remix"} onClick={() => setGoal("remix")} icon={<WandSparkles size={20} />} title="Remodelagem criativa" description="Planeja novo gancho, roteiro, ritmo, locução, trilha e cenas de apoio para criar uma edição transformada." />
              </div>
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
            <span className="rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-xs text-amber-200">Processamento aguardando integração</span>
          </div>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,0.65fr)]">
            <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#080d13]">
              {previewUrl ? <video src={previewUrl} controls playsInline className="max-h-[480px] w-full object-contain" /> : <div className="px-6 text-center"><Film className="mx-auto mb-3 text-slate-600" size={34} /><p className="text-sm text-slate-400">A prévia do vídeo aparecerá aqui</p><p className="mt-1 text-xs text-slate-600">Selecione um arquivo local para visualizar.</p></div>}
            </div>
            <div className="flex flex-col justify-between gap-4">
              <div className="space-y-3 rounded-xl border border-white/10 bg-[#0b1118] p-4 text-sm">
                <SummaryLine label="Entrada" value={inputMode === "link" ? (sourceUrl ? "Link informado" : "Aguardando link") : inputMode === "file" ? (file?.name ?? "Aguardando arquivo") : (prompt ? "Prompt informado" : "Aguardando prompt")} />
                <SummaryLine label="Objetivo" value={goal === "privacy" ? "Limpeza de metadados" : "Remodelagem criativa"} />
                <SummaryLine label="Formato" value={format === "vertical" ? "Vertical · 9:16" : "Cinema · 16:9"} />
                <SummaryLine label="Duração" value={durations.find((item) => item.seconds === duration)?.label ?? "60s"} />
              </div>
              <button type="button" onClick={requestProcessing} disabled={!canPrepare} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-4 py-3 text-sm font-bold text-[#171717] transition hover:bg-[#e5c65d] disabled:cursor-not-allowed disabled:opacity-40"><Play size={17} fill="currentColor" /> Preparar projeto de vídeo</button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => toast.info("O download ficará disponível após a integração do processador.")} disabled className="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-slate-500 disabled:cursor-not-allowed"><ArrowDownToLine size={14} /> Baixar MP4</button>
                <button type="button" onClick={copyPrompt} className="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-slate-300 transition hover:border-[#d4af37]/50 hover:text-[#e5c65d]"><Copy size={14} /> Copiar prompt</button>
                <button type="button" onClick={() => toast.info("O raio-X do gancho será exibido após conectar a análise de vídeo.")} disabled className="col-span-2 flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-slate-500 disabled:cursor-not-allowed"><ScanSearch size={14} /> Ver raio-X do gancho viral</button>
              </div>
            </div>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-slate-600">
          <span>Chequetto AI · Super Modelador de Vídeos</span>
          <span className="flex items-center gap-1"><Check size={13} className="text-[#d4af37]" /> Seus arquivos locais permanecem no navegador até o envio.</span>
        </footer>
      </div>
    </main>
  );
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
