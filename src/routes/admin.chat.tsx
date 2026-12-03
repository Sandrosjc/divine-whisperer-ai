import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { ArrowLeft, LoaderCircle, MessageSquare, Send, ShieldCheck, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/admin/chat")({
  head: () => ({ meta: [{ title: "Chat ADM — Chequetto" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: AdminChat,
});

type Message = { id: string; role: "user" | "assistant"; content: string };

function AdminChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  useEffect(() => { inputRef.current?.focus(); }, [busy]);

  async function send() {
    const content = input.trim();
    if (!content || busy) return;
    const next = [...messages, { id: crypto.randomUUID(), role: "user" as const, content }];
    const answerId = crypto.randomUUID();
    setMessages([...next, { id: answerId, role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token;
      if (!accessToken) throw new Error("Sua sessão expirou. Entre novamente no painel administrativo.");
      const response = await fetch("/api/admin-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({
          language: "pt-BR",
          messages: next.slice(-20).map(({ role, content: text }) => ({ role, content: text })),
        }),
      });
      if (!response.ok || !response.body) {
        const payload = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(payload.error || "Não foi possível enviar a mensagem.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let full = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });
        setMessages((current) => current.map((message) => message.id === answerId ? { ...message, content: full } : message));
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Falha de conexão com a Chequetto.";
      setError(message);
      setMessages((current) => current.filter((item) => item.id !== answerId));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-5rem)] flex-col overflow-hidden rounded-2xl border bg-background">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-card px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo size={34} />
          <div>
            <div className="flex items-center gap-2"><h1 className="font-display text-lg font-semibold">Chat ADM</h1><span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold">Sem travas</span></div>
            <p className="text-xs text-muted-foreground">Conversa administrativa privada nesta sessão</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => { setMessages([]); setError(""); }} disabled={busy}><Trash2 className="mr-2 h-4 w-4" /> Nova conversa</Button>
          <Button asChild type="button" variant="outline" size="sm"><Link to="/chat"><MessageSquare className="mr-2 h-4 w-4" /> Voltar ao chat</Link></Button>
          <Button asChild type="button" variant="outline" size="sm"><Link to="/admin"><ArrowLeft className="mr-2 h-4 w-4" /> Voltar ao painel</Link></Button>
        </div>
      </header>

      <div className="flex items-center gap-2 border-b border-gold/20 bg-gold/5 px-4 py-2 text-xs text-muted-foreground sm:px-6">
        <ShieldCheck className="h-4 w-4 shrink-0 text-gold" /> Acesso validado no servidor. Sem consumo de créditos ou cota diária; mensagens não entram no histórico dos clientes.
      </div>

      <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-4xl space-y-6">
          {messages.length === 0 && <div className="grid min-h-64 place-items-center text-center"><div className="max-w-md"><div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-gold/30 bg-gold/10 text-gold"><MessageSquare /></div><h2 className="text-xl font-semibold">Olá! Este é o Chat ADM.</h2><p className="mt-2 text-sm text-muted-foreground">Use este espaço para testar e conversar com a Chequetto sem consumir a cota da sua conta.</p></div></div>}
          {messages.map((message) => message.role === "user" ? (
            <div key={message.id} className="flex justify-end"><div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-ee-sm bg-primary px-4 py-3 text-sm text-primary-foreground">{message.content}</div></div>
          ) : (
            <div key={message.id} className="flex gap-3"><div className="mt-1 shrink-0"><Logo size={27} /></div><div className="prose-chq min-w-0 flex-1 text-sm">{message.content ? <ReactMarkdown>{message.content}</ReactMarkdown> : <p className="animate-pulse text-muted-foreground">A Chequetto está pensando…</p>}</div></div>
          ))}
          <div ref={endRef} />
        </div>
      </main>

      {error && <p role="alert" className="border-t border-destructive/20 bg-destructive/5 px-4 py-2 text-center text-sm text-destructive">{error}</p>}
      <form onSubmit={(event) => { event.preventDefault(); void send(); }} className="border-t bg-card/60 p-3 sm:p-4">
        <div className="mx-auto flex max-w-4xl items-end gap-2 rounded-2xl border bg-background p-2 focus-within:ring-1 focus-within:ring-ring">
          <Textarea ref={inputRef} rows={1} value={input} placeholder="Escreva sua mensagem para a Chequetto…" disabled={busy} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} className="max-h-40 min-h-10 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0" />
          <Button type="submit" size="icon" disabled={busy || !input.trim()} aria-label="Enviar mensagem">{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}</Button>
        </div>
        <p className="mx-auto mt-2 max-w-4xl text-center text-[11px] text-muted-foreground">A conversa permanece apenas na memória desta página. Ao sair ou atualizar, ela não será recuperada.</p>
      </form>
    </div>
  );
}
