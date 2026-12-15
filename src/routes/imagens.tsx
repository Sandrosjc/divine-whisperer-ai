import { useRef, useState, type ChangeEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownToLine, Check, Copy, ImagePlus, LoaderCircle, RefreshCw, Sparkles, Upload, WandSparkles, X } from "lucide-react";
import { toast } from "sonner";

type Aspect = "square" | "vertical" | "horizontal";
type Mode = "prompt" | "reference";

const styles = [
  "Foto Hiper-Realista",
  "Cinema 8K",
  "Logotipo/Vetor",
  "3D Render",
  "Desenho/Anime",
  "Gastronomia/Receitas",
  "Arquitetura/Design",
];

const dimensions: Record<Aspect, { label: string; ratio: string; width: number; height: number; use: string }> = {
  square: { label: "Quadrado", ratio: "1:1", width: 1024, height: 1024, use: "Posts" },
  vertical: { label: "Vertical", ratio: "9:16", width: 768, height: 1344, use: "Stories · Reels · TikTok" },
  horizontal: { label: "Horizontal", ratio: "16:9", width: 1344, height: 768, use: "YouTube · Banner" },
};

export const Route = createFileRoute("/imagens")({
  head: () => ({
    meta: [
      { title: "Chequetto AI · Criador de Imagens" },
      { name: "description", content: "Crie imagens originais com inteligência artificial no estúdio visual Chequetto AI." },
      { property: "og:title", content: "Chequetto AI · Criador de Imagens" },
      { property: "og:description", content: "Seu estúdio criativo para transformar ideias em imagens." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
      { property: "og:url", content: "https://www.chequetto.online/imagens" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Chequetto AI · Criador de Imagens" },
      { name: "twitter:description", content: "Crie imagens originais com inteligência artificial." },
      { name: "twitter:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/imagens" }],
  }),
  component: ImagesStudio,
});

function ImagesStudio() {
  const [mode, setMode] = useState<Mode>("prompt");
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("Foto Hiper-Realista");
  const [customStyle, setCustomStyle] = useState("");
  const [aspect, setAspect] = useState<Aspect>("square");
  const [reference, setReference] = useState<File | null>(null);
  const [referencePreview, setReferencePreview] = useState("");
  const [result, setResult] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const chooseReference = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Escolha um arquivo de imagem."); return; }
    if (file.size > 3 * 1024 * 1024) { toast.error("A imagem de referência deve ter até 3 MB."); return; }
    if (referencePreview) URL.revokeObjectURL(referencePreview);
    setReference(file);
    setReferencePreview(URL.createObjectURL(file));
    setMode("reference");
  };

  const generate = async (variation = false) => {
    const description = prompt.trim();
    if (description.length < 4) { toast.error("Descreva a imagem que deseja criar."); return; }
    setLoading(true);
    setStatus(variation ? "Preparando uma nova interpretação..." : "A Chequetto está criando sua imagem...");
    setResult("");
    setSourceUrl("");
    try {
      let referenceImage: string | undefined;
      if (mode === "reference" && reference) {
        referenceImage = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Não foi possível ler a imagem."));
          reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
          reader.readAsDataURL(reference);
        });
      }
      const response = await fetch("/api/public/imagens/gerar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: description,
          style: customStyle.trim() || style,
          width: dimensions[aspect].width,
          height: dimensions[aspect].height,
          ...(referenceImage ? { referenceImage } : {}),
          variation,
        }),
      });
      if (!response.ok) {
        let message = "Não foi possível gerar a imagem agora. Tente novamente.";
        try { const body = await response.json() as { error?: string }; if (body.error) message = body.error; } catch { /* resposta sem JSON */ }
        throw new Error(message);
      }
      const blob = await response.blob();
      if (!blob.type.startsWith("image/") || !blob.size) throw new Error("O serviço não retornou uma imagem válida.");
      setResult(URL.createObjectURL(blob));
      setSourceUrl(response.headers.get("x-image-source") || "");
      setStatus("Imagem pronta em alta resolução.");
      toast.success("Imagem criada com sucesso.");
    } catch (error) {
      setStatus("");
      toast.error(error instanceof Error ? error.message : "Falha ao criar a imagem.");
    } finally { setLoading(false); }
  };

  const download = async () => {
    if (!result) return;
    try {
      const response = await fetch(result);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "chequetto-imagem.png";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch { toast.error("Não foi possível baixar a imagem."); }
  };

  const copyLink = async () => {
    if (!sourceUrl) { toast.error("O link público não está disponível."); return; }
    try { await navigator.clipboard.writeText(sourceUrl); toast.success("Link copiado."); }
    catch { toast.error("Não foi possível copiar o link."); }
  };

  return (
    <main className="h-[calc(100dvh-64px)] min-h-[calc(100dvh-64px)] max-h-[calc(100dvh-64px)] overflow-hidden bg-[#080d14] px-3 py-3 text-white sm:px-5">
      <div className="mx-auto flex h-full max-w-[1440px] flex-col overflow-hidden">
        <header className="mb-3 shrink-0">
          <div>
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#d4af37]">CHEQUETTO CREATIVE STUDIO</div>
            <h1 className="text-2xl font-semibold tracking-tight">Criar Imagem</h1>
            
          </div>
          
        </header>

        <div className="grid min-h-0 flex-1 gap-4 overflow-hidden lg:grid-cols-[minmax(340px,0.82fr)_minmax(0,1.18fr)]">
          <section className="flex min-h-0 flex-col gap-3 overflow-hidden rounded-2xl bg-[#0b1118] p-4">
            <div>
              <h2 className="mb-2 text-xs font-semibold text-slate-300">Como deseja criar?</h2>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-black/25 p-1">
                <button type="button" onClick={() => setMode("prompt")} className={`flex items-center justify-center gap-2 rounded-md px-2 py-2 text-xs transition ${mode === "prompt" ? "bg-[#d4af37] font-semibold text-[#111]" : "text-slate-400 hover:text-white"}`}><WandSparkles size={16} /> Modo Prompt</button>
                <button type="button" onClick={() => setMode("reference")} className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm transition ${mode === "reference" ? "bg-[#d4af37] font-semibold text-[#111]" : "text-slate-400 hover:text-white"}`}><ImagePlus size={16} /> Imagem de Referência</button>
              </div>
            </div>

            {mode === "prompt" ? (
              <div>
                <label htmlFor="image-prompt" className="mb-1 block text-xs font-medium text-slate-300">Descreva sua criação</label>
                <textarea id="image-prompt" value={prompt} onChange={event => setPrompt(event.target.value)} rows={3} maxLength={1800} placeholder="Descreva o que deseja criar..." className="w-full resize-none rounded-lg border border-white/10 bg-[#080d14] px-3 py-2 text-sm leading-5 text-white outline-none placeholder:text-slate-500 focus:border-[#d4af37]/70" />
              </div>
            ) : (
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">Imagem de referência</label>
                <button type="button" onClick={() => inputRef.current?.click()} className="flex min-h-20 w-full flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed border-[#d4af37]/35 bg-black/20 p-2 text-center hover:bg-white/[0.03]">
                  {referencePreview ? <img src={referencePreview} alt="Imagem de referência" className="max-h-24 max-w-full rounded-lg object-contain" /> : <><Upload className="mb-3 text-[#d4af37]" size={28} /><span className="text-sm font-medium">Enviar imagem de referência</span><span className="mt-1 text-xs text-slate-500">PNG, JPG ou WEBP · até 3 MB</span></>}
                </button>
                <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={chooseReference} />
                {reference && <button type="button" onClick={() => { setReference(null); setReferencePreview(""); }} className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"><X size={13} /> Remover imagem</button>}
                <textarea value={prompt} onChange={event => setPrompt(event.target.value)} rows={3} maxLength={1800} placeholder="Descreva o que deseja criar ou modificar..." className="w-full resize-none rounded-lg border border-white/10 bg-[#080d14] px-3 py-2 text-sm leading-5 text-white outline-none placeholder:text-slate-500 focus:border-[#d4af37]/70" />
              </div>
            )}

            <div>
              <h2 className="mb-2 text-xs font-semibold text-slate-300">Estilo</h2>
              <div className="grid grid-cols-3 gap-1.5">
                {styles.map(item => <button key={item} type="button" onClick={() => { setStyle(item); setCustomStyle(""); }} className={`rounded-full border px-2 py-1.5 text-[11px] transition ${style === item && !customStyle ? "border-[#d4af37] bg-[#d4af37]/15 text-[#f0d782]" : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white"}`}>{item}</button>)}
              </div>
              
            </div>

            <div>
              <h2 className="mb-2 text-xs font-semibold text-slate-300">Proporção</h2>
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(dimensions) as Aspect[]).map(key => <button key={key} type="button" onClick={() => setAspect(key)} className={`rounded-lg border px-2 py-2 text-center transition ${aspect === key ? "border-[#d4af37]/70 bg-[#d4af37]/10" : "border-white/10 bg-white/[0.02] hover:border-white/20"}`}>
                  <span className="block text-sm font-semibold text-slate-200">{dimensions[key].label} <span className="text-[#d4af37]">{dimensions[key].ratio}</span></span>
                  
                  
                </button>)}
              </div>
            </div>

            <button type="button" disabled={loading || prompt.trim().length < 4} onClick={() => void generate()} className="mt-auto flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#d4af37] px-4 py-3 text-sm font-bold text-[#111] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
              {loading ? <><LoaderCircle className="animate-spin" size={18} /> Criando imagem...</> : <><Sparkles size={18} /> GERAR IMAGEM</>}
            </button>
            
          </section>

          <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl bg-[#0b1118] p-4">
            <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
              <div><h2 className="text-base font-semibold">Sua imagem</h2><p className="text-xs text-slate-500">Prévia em alta resolução</p></div>
              {result && <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[10px] text-emerald-300"><Check className="mr-1 inline" size={12} /> Pronta</span>}
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl bg-[#080d14] p-2">
              {loading ? <div className="w-full space-y-4">
                <div className="aspect-square max-h-full w-full animate-pulse rounded-lg bg-gradient-to-br from-white/[0.04] via-[#d4af37]/[0.12] to-white/[0.04]" />
                <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full w-2/3 animate-pulse rounded-full bg-[#d4af37]" /></div>
                <p className="text-center text-xs text-[#d4af37]">{status}</p>
              </div> : result ? <img src={result} alt="Imagem criada pela Chequetto AI" className="max-h-full max-w-full rounded-lg object-contain" /> : <div className="max-w-xs text-center"><div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d4af37]/20 bg-[#d4af37]/[0.06]"><ImagePlus className="text-[#d4af37]" size={28} /></div><p className="text-sm font-medium text-slate-300">Sua próxima ideia começa aqui</p><p className="mt-2 text-xs leading-5 text-slate-500">Configure o estilo, descreva sua imagem e clique em Gerar Imagem.</p></div>}
            </div>
            {status && !loading && <p className="mt-3 text-center text-xs text-slate-400">{status}</p>}
            {result && <div className="mt-3 grid shrink-0 grid-cols-2 gap-2">
              <button type="button" onClick={() => void download()} className="flex items-center justify-center gap-2 rounded-lg bg-[#d4af37] px-3 py-3 text-sm font-semibold text-[#111] hover:brightness-110"><ArrowDownToLine size={16} /> Baixar</button>
              <button type="button" onClick={() => void copyLink()} className="flex items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-3 text-sm text-slate-200 hover:bg-white/[0.05]"><Copy size={16} /> Copiar link</button>
              <button type="button" onClick={() => void generate(true)} disabled={loading} className="col-span-2 flex items-center justify-center gap-2 rounded-lg border border-[#d4af37]/35 px-3 py-3 text-sm text-[#e8cb72] hover:bg-[#d4af37]/[0.07]"><RefreshCw size={15} /> Criar variação</button>
            </div>}
          </section>
        </div>
        
      </div>
    </main>
  );
}
