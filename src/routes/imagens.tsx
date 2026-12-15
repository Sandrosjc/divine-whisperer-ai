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
    <main className="min-h-[calc(100dvh-64px)] bg-[#080d14] px-4 py-8 text-slate-100 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.28em] text-[#d4af37]"><Sparkles size={14} /> Chequetto Creative Studio</div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Criador de Imagens</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">Transforme sua ideia em uma imagem original. Sem consumir tokens de conversa.</p>
          </div>
          <div className="rounded-full border border-[#d4af37]/30 bg-[#d4af37]/[0.07] px-4 py-2 text-xs text-[#e8cb72]">Estúdio de criação · IA</div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
          <section className="space-y-6 rounded-2xl border border-white/10 bg-[#0b1118] p-5 shadow-2xl shadow-black/20 sm:p-7">
            <div>
              <h2 className="mb-3 text-sm font-semibold text-slate-200">1. Como deseja criar?</h2>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-black/30 p-1">
                <button type="button" onClick={() => setMode("prompt")} className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm transition ${mode === "prompt" ? "bg-[#d4af37] font-semibold text-[#111]" : "text-slate-400 hover:text-white"}`}><WandSparkles size={16} /> Modo Prompt</button>
                <button type="button" onClick={() => setMode("reference")} className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm transition ${mode === "reference" ? "bg-[#d4af37] font-semibold text-[#111]" : "text-slate-400 hover:text-white"}`}><ImagePlus size={16} /> Imagem de Referência</button>
              </div>
            </div>

            {mode === "prompt" ? (
              <div>
                <label htmlFor="image-prompt" className="mb-2 block text-sm font-medium text-slate-200">Descreva sua criação</label>
                <textarea id="image-prompt" value={prompt} onChange={event => setPrompt(event.target.value)} rows={6} maxLength={1800} placeholder="Descreva a imagem que deseja criar em detalhes..." className="w-full resize-y rounded-xl border border-white/10 bg-[#080d14] px-4 py-4 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-[#d4af37]/70 focus:ring-2 focus:ring-[#d4af37]/10" />
              </div>
            ) : (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-slate-200">Imagem base e orientação de transformação</label>
                <button type="button" onClick={() => inputRef.current?.click()} className="flex min-h-44 w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#d4af37]/40 bg-black/20 p-4 text-center hover:bg-white/[0.03]">
                  {referencePreview ? <img src={referencePreview} alt="Imagem de referência" className="max-h-56 max-w-full rounded-lg object-contain" /> : <><Upload className="mb-3 text-[#d4af37]" size={28} /><span className="text-sm font-medium">Enviar imagem de referência</span><span className="mt-1 text-xs text-slate-500">PNG, JPG ou WEBP · até 3 MB</span></>}
                </button>
                <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={chooseReference} />
                {reference && <button type="button" onClick={() => { setReference(null); setReferencePreview(""); }} className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"><X size={13} /> Remover imagem</button>}
                <textarea value={prompt} onChange={event => setPrompt(event.target.value)} rows={3} maxLength={1800} placeholder="Como deseja modificar a imagem? Ex.: preserve o objeto principal e transforme o cenário em um jardim cinematográfico..." className="w-full rounded-xl border border-white/10 bg-[#080d14] px-4 py-3 text-sm leading-6 text-white outline-none placeholder:text-slate-600 focus:border-[#d4af37]/70" />
              </div>
            )}

            <div>
              <h2 className="mb-3 text-sm font-semibold text-slate-200">2. Escolha o estilo</h2>
              <div className="flex flex-wrap gap-2">
                {styles.map(item => <button key={item} type="button" onClick={() => { setStyle(item); setCustomStyle(""); }} className={`rounded-full border px-3 py-2 text-xs transition ${style === item && !customStyle ? "border-[#d4af37] bg-[#d4af37]/15 text-[#f0d782]" : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white"}`}>{item}</button>)}
              </div>
              <input value={customStyle} onChange={event => setCustomStyle(event.target.value)} placeholder="Ajuste opcional de estilo ou acabamento..." className="mt-3 w-full rounded-lg border border-white/10 bg-[#080d14] px-3 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-[#d4af37]/60" />
            </div>

            <div>
              <h2 className="mb-3 text-sm font-semibold text-slate-200">3. Formato da imagem</h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(Object.keys(dimensions) as Aspect[]).map(key => <button key={key} type="button" onClick={() => setAspect(key)} className={`rounded-xl border p-3 text-left transition ${aspect === key ? "border-[#d4af37]/70 bg-[#d4af37]/10" : "border-white/10 bg-white/[0.02] hover:border-white/20"}`}>
                  <span className="block text-sm font-semibold text-slate-200">{dimensions[key].label} <span className="text-[#d4af37]">{dimensions[key].ratio}</span></span>
                  <span className="mt-1 block text-[11px] text-slate-500">{dimensions[key].width} × {dimensions[key].height}</span>
                  <span className="mt-1 block text-[10px] text-slate-600">{dimensions[key].use}</span>
                </button>)}
              </div>
            </div>

            <button type="button" disabled={loading || prompt.trim().length < 4} onClick={() => void generate()} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f0d782] px-5 py-4 text-sm font-bold text-[#111] shadow-lg shadow-[#d4af37]/10 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
              {loading ? <><LoaderCircle className="animate-spin" size={18} /> Criando imagem...</> : <><Sparkles size={18} /> GERAR IMAGEM</>}
            </button>
            <p className="text-center text-[11px] text-slate-600">Geração independente do chat · não utiliza tokens de texto da conversa</p>
          </section>

          <section className="min-h-[480px] rounded-2xl border border-white/10 bg-[#0b1118] p-5 shadow-2xl shadow-black/20 sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div><h2 className="text-lg font-semibold">Sua criação</h2><p className="mt-1 text-xs text-slate-500">Prévia em alta resolução</p></div>
              {result && <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[10px] text-emerald-300"><Check className="mr-1 inline" size={12} /> Pronta</span>}
            </div>
            <div className="flex min-h-[340px] items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#080d14] p-3">
              {loading ? <div className="w-full space-y-4">
                <div className="aspect-square w-full animate-pulse rounded-lg bg-gradient-to-br from-white/[0.04] via-white/[0.10] to-white/[0.04]" />
                <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full w-2/3 animate-pulse rounded-full bg-[#d4af37]" /></div>
                <p className="text-center text-xs text-[#d4af37]">{status}</p>
              </div> : result ? <img src={result} alt="Imagem criada pela Chequetto AI" className="max-h-[620px] w-full rounded-lg object-contain" /> : <div className="max-w-xs text-center"><div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d4af37]/20 bg-[#d4af37]/[0.06]"><ImagePlus className="text-[#d4af37]" size={28} /></div><p className="text-sm font-medium text-slate-300">Sua próxima ideia começa aqui</p><p className="mt-2 text-xs leading-5 text-slate-500">Configure o estilo, descreva sua imagem e clique em Gerar Imagem.</p></div>}
            </div>
            {status && !loading && <p className="mt-3 text-center text-xs text-slate-400">{status}</p>}
            {result && <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => void download()} className="flex items-center justify-center gap-2 rounded-lg bg-[#d4af37] px-3 py-3 text-sm font-semibold text-[#111] hover:brightness-110"><ArrowDownToLine size={16} /> Baixar imagem</button>
              <button type="button" onClick={() => void copyLink()} className="flex items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-3 text-sm text-slate-200 hover:bg-white/[0.05]"><Copy size={16} /> Copiar link</button>
              <button type="button" onClick={() => void generate(true)} disabled={loading} className="col-span-2 flex items-center justify-center gap-2 rounded-lg border border-[#d4af37]/35 px-3 py-3 text-sm text-[#e8cb72] hover:bg-[#d4af37]/[0.07]"><RefreshCw size={15} /> Criar variação</button>
            </div>}
          </section>
        </div>
        <footer className="mt-6 flex items-center justify-center gap-2 text-[11px] text-slate-600"><Sparkles size={12} className="text-[#d4af37]" /> Chequetto AI · Criatividade sem limites</footer>
      </div>
    </main>
  );
}
