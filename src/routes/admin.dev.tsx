import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import { Bot, Code2, Copy, ExternalLink, Globe, Mic, MicOff, Plus, Send, Terminal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/admin/dev")({
  head: () => ({ meta: [{ title: "Chucks Chat Programador | Chequetto Dev" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: ChucksDeveloperChat,
});

type ResearchSource = { title: string; url: string; snippet: string; kind: string };
type Message = { id: string; role: "user" | "assistant"; content: string; sources?: ResearchSource[] };
type RecognitionResult = { transcript: string };
type RecognitionEvent = { results: ArrayLike<ArrayLike<RecognitionResult>> };
type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};
type RecognitionWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

function ChucksDeveloperChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [searchEnabled, setSearchEnabled] = useState(true);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<Recognition | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("chq_dev_chat_history");
      if (saved) {
        const parsed = JSON.parse(saved) as Message[];
        if (Array.isArray(parsed)) setMessages(parsed.filter((item) => item && typeof item.id === "string" && (item.role === "user" || item.role === "assistant") && typeof item.content === "string"));
      }
    } catch {
      toast.error("Não foi possível recuperar o histórico salvo do Chucks.");
    } finally {
      setHistoryLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!historyLoaded) return;
    try { localStorage.setItem("chq_dev_chat_history", JSON.stringify(messages)); }
    catch { toast.error("Não foi possível salvar o histórico local desta conversa."); }
  }, [messages, historyLoaded]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => () => recognitionRef.current?.stop(), []);

  async function sendMessage() {
    const text = input.trim();
    if (!text || busy) return;
    const next: Message[] = [...messages, { id: crypto.randomUUID(), role: "user", content: text }];
    const assistantId = crypto.randomUUID();
    setMessages([...next, { id: assistantId, role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    try {
      const response = await fetch("/api/admin/dev-chat", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-30).map(({ role, content }) => ({ role, content })), message: text, searchEnabled }),
      });
      if (!response.ok || !response.body) {
        const payload = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(payload.error || "Falha ao conversar com o Chucks Chat.");
      }
      const rawSources = response.headers.get("X-Chucks-Research-Sources");
      let researchSources: ResearchSource[] = [];
      if (rawSources) {
        try { researchSources = JSON.parse(decodeURIComponent(rawSources)) as ResearchSource[]; } catch { researchSources = []; }
      }
      setMessages((current) => current.map((message) => message.id === assistantId ? { ...message, sources: researchSources } : message));
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setMessages((current) => current.map((message) => message.id === assistantId ? { ...message, content: answer } : message));
      }
      if (!answer.trim()) throw new Error("A IA retornou uma resposta vazia.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro de conexão.";
      setMessages((current) => current.map((item) => item.id === assistantId ? { ...item, content: "Não foi possível concluir: " + message } : item));
      toast.error(message);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function toggleMicrophone() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const Speech = (window as RecognitionWindow).SpeechRecognition || (window as RecognitionWindow).webkitSpeechRecognition;
    if (!Speech) {
      toast.error("O reconhecimento de voz não está disponível neste navegador. Use o Chrome ou digite sua mensagem.");
      return;
    }
    const recognition = new Speech();
    recognition.lang = "pt-BR";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0]?.transcript ?? "").join(" ").trim();
      if (transcript) setInput((current) => current.trim() ? current.trim() + " " + transcript : transcript);
    };
    recognition.onerror = () => {
      setListening(false);
      toast.error("Não foi possível reconhecer sua voz. Confira a permissão do microfone.");
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      toast.error("Não foi possível iniciar o microfone.");
    }
  }

  function clearConversation() {
    if (busy) return;
    if (!window.confirm("Limpar toda a conversa salva do Chucks e começar um raciocínio novo?")) return;
    setMessages([]);
    setInput("");
    try { localStorage.removeItem("chq_dev_chat_history"); } catch { /* armazenamento pode estar indisponível */ }
    toast.success("Conversa limpa.");
    inputRef.current?.focus();
  }

  return (
    <div className="flex h-[calc(100dvh-7.5rem)] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 text-slate-100 shadow-xl">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-2 text-emerald-300"><Code2 size={23} /></div>
          <div>
            <h1 className="text-base font-semibold sm:text-lg">Chucks Chat Programador — Chequetto Dev</h1>
            <p className="mt-1 flex items-center gap-2 text-xs text-emerald-300"><span className="h-2 w-2 rounded-full bg-emerald-400" />Cota Ilimitada · Engenheiro Sandro</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <Button asChild type="button" variant="outline" size="sm" className="border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"><a href="https://github.com/Sandrosjc/divine-whisperer-ai" target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" /> GitHub</a></Button>
        <Button asChild type="button" variant="outline" size="sm" className="border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"><a href="https://dashboard.render.com/" target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" /> Render</a></Button>
        <Button asChild type="button" variant="outline" size="sm" className="border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"><a href="https://vercel.com/dashboard" target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" /> Vercel</a></Button>
        <Button type="button" variant="outline" size="sm" aria-pressed={searchEnabled} onClick={() => setSearchEnabled((value) => !value)} className={searchEnabled ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20" : "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"}>
          <Globe className="mr-2 h-4 w-4" /> Pesquisa Online &amp; Dados Públicos ({searchEnabled ? "Ativa" : "Desativada"})
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={clearConversation} disabled={busy} className="border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700">
          <Plus className="mr-2 h-4 w-4" /> Limpar conversa
        </Button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-3 py-5 sm:px-6">
        <div className="mx-auto max-w-4xl space-y-6">
          {messages.length === 0 && (
            <div className="mx-auto mt-10 max-w-xl text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-400/10 text-emerald-300"><Terminal size={28} /></div>
              <h2 className="text-xl font-semibold">Ambiente de engenharia Chequetto Dev</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">Descreva um bug, cole um trecho de código ou peça uma análise de arquitetura. Este chat usa uma instrução técnica dedicada e não consome a cota diária do chat público.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">{[
                "Auditar segurança de rotas",
                "Gerar SQL de migration",
                "Analisar erro de deploy",
                "Otimizar performance React",
              ].map((shortcut) => <Button key={shortcut} type="button" variant="outline" size="sm" onClick={() => { setInput(shortcut); inputRef.current?.focus(); }} className="border-emerald-500/30 bg-emerald-500/5 text-emerald-200 hover:bg-emerald-500/15">⚡ {shortcut}</Button>)}</div>
            </div>
          )}
          {messages.map((message) => (
            <div key={message.id} className={message.role === "user" ? "flex justify-end" : "flex items-start gap-3"}>
              {message.role === "assistant" && <div className="mt-1 rounded-lg bg-emerald-400/10 p-2 text-emerald-300"><Bot size={18} /></div>}
              <div className={message.role === "user" ? "max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-slate-800 px-4 py-3 text-sm leading-6 text-slate-100" : "min-w-0 max-w-[92%] flex-1 text-sm leading-7 text-slate-200"}>
                {message.role === "user" ? message.content : message.content ? (
                  <div className="prose prose-invert max-w-none prose-pre:p-0 prose-pre:bg-transparent prose-code:text-emerald-200">
                    <ReactMarkdown components={{
                      pre: ({ children }) => <div className="my-4 overflow-hidden rounded-xl border border-slate-700 bg-[#080f1d]"><div className="flex items-center justify-between border-b border-slate-700 px-3 py-2 text-xs text-slate-400"><span className="flex items-center gap-2"><Code2 size={13} /> {extractLanguage(children)}</span><button type="button" onClick={() => { const code = extractCode(children); void navigator.clipboard.writeText(code).then(() => { setCopied(message.id); window.setTimeout(() => setCopied(null), 1500); }).catch(() => toast.error("Não foi possível copiar o código.")); }} className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-slate-700"><Copy size={13} />{copied === message.id ? "Copiado" : "Copiar código"}</button></div><pre className="overflow-x-auto p-4 text-xs leading-6"><code>{children}</code></pre></div>,
                    }}>{message.content}</ReactMarkdown>
                  </div>
                ) : <span className="animate-pulse text-slate-500">Analisando e preparando a resposta…</span>}
                {message.role === "assistant" && !!message.sources?.length && (
                  <details className="mt-3 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs">
                    <summary className="cursor-pointer text-emerald-300">🌐 Fontes consultadas ({message.sources.length})</summary>
                    <ul className="mt-2 space-y-2">{message.sources.map((source, index) => <li key={source.url + index}><a href={source.url} target="_blank" rel="noreferrer" className="font-medium text-sky-300 underline underline-offset-2">{source.title}</a><p className="mt-1 text-slate-400">{source.snippet}</p></li>)}</ul>
                  </details>
                )}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>
      </main>

      <form onSubmit={(event) => { event.preventDefault(); void sendMessage(); }} className="border-t border-slate-800 bg-slate-900 p-3 sm:p-4">
        <div className="mx-auto mb-3 flex max-w-4xl flex-wrap gap-2">{[
          "Auditar segurança de rotas",
          "Gerar SQL de migration",
          "Analisar erro de deploy",
          "Otimizar performance React",
        ].map((shortcut) => <Button key={shortcut} type="button" variant="outline" size="sm" onClick={() => { setInput(shortcut); inputRef.current?.focus(); }} className="border-slate-700 bg-slate-800 text-xs text-slate-200 hover:border-emerald-500/50 hover:bg-slate-700">⚡ {shortcut}</Button>)}</div>
        <div className="mx-auto flex max-w-4xl items-end gap-2">
          <Button type="button" variant="outline" size="icon" aria-label={listening ? "Parar microfone" : "Falar por voz"} onClick={toggleMicrophone} className="h-11 w-11 shrink-0 border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700">
            {listening ? <MicOff size={18} className="text-red-400" /> : <Mic size={18} />}
          </Button>
          <Textarea ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} placeholder="Pergunte sobre código, bugs, arquitetura..." rows={1} className="max-h-40 min-h-11 resize-y border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-400" />
          <Button type="submit" disabled={!input.trim() || busy} className="h-11 shrink-0 bg-emerald-500 px-4 text-slate-950 hover:bg-emerald-400"><Send size={17} /><span className="ml-2 hidden sm:inline">Enviar</span></Button>
        </div>
        <p className="mx-auto mt-2 max-w-4xl text-[11px] text-slate-500">Enter envia · Shift + Enter quebra linha · Conversa restrita à sessão administrativa.</p>
      </form>
    </div>
  );
}

function extractLanguage(node: ReactNode): string {
  if (Array.isArray(node)) return node.map(extractLanguage).find(Boolean) ?? "Código";
  if (node && typeof node === "object" && "props" in node) {
    const props = (node as { props?: { className?: string; children?: ReactNode } }).props;
    const match = props?.className?.match(/language-([\w+-]+)/);
    if (match?.[1]) return match[1].toUpperCase();
    return extractLanguage(props?.children);
  }
  return "Código";
}

function extractCode(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractCode).join("");
  if (node && typeof node === "object" && "props" in node) return extractCode((node as { props?: { children?: ReactNode } }).props?.children);
  return "";
}
