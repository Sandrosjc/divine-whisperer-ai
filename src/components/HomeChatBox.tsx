import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Mic, Send, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type ChatMessage = { role: "user" | "assistant"; content: string };

const AVATAR = "/images/sandro-chequetto-ai.webp";
const QUICK = ["Como funciona o QR Code?", "Quais são os valores?", "Quero ser representante"];
const WELCOME = "Olá! Sou o Chequetto, seu vendedor online. Me conte sobre o seu negócio que eu te mostro como vender pelo QR Code no balcão e online.";

/**
 * Chat da página principal.
 * Na imagem fica só um cartão simples "Conversar com o Chequetto".
 * Ao clicar, abre uma janela de conversa centralizada (no celular ocupa a tela).
 */
export function HomeChatBox() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [recording, setRecording] = useState(false);
  const [open, setOpen] = useState(false);
  const [sound, setSound] = useState(false);
  const [mounted, setMounted] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, notice, busy, open]);
  useEffect(() => () => { recognitionRef.current?.stop(); window.speechSynthesis?.cancel(); }, []);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    setTimeout(() => inputRef.current?.focus(), 50);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKey); };
  }, [open]);

  function speak(text: string) {
    if (!sound || typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ""));
    u.lang = "pt-BR";
    window.speechSynthesis.speak(u);
  }

  function toggleSound() {
    setSound(current => {
      if (current) window.speechSynthesis?.cancel();
      return !current;
    });
  }

  async function sendMessage(value = draft) {
    const message = value.trim().slice(0, 2000);
    if (busy || !message) return;
    const next = [...messages, { role: "user" as const, content: message }];
    setMessages(next); setDraft(""); setNotice(""); setBusy(true); setOpen(true);
    try {
      const { data } = await supabase.auth.getSession();
      let answer = "";
      if (data.session) {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
          body: JSON.stringify({ message, language: "pt" }),
        });
        if (response.status === 402) { setNotice("Você atingiu o limite de mensagens do seu plano."); return; }
        if (!response.ok || !response.body) throw new Error("Não foi possível responder agora. Tente novamente.");
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        setMessages(current => [...current, { role: "assistant", content: "" }]);
        setBusy(false);
        for (;;) {
          const { done, value: chunk } = await reader.read();
          if (done) break;
          answer += decoder.decode(chunk, { stream: true });
          const partial = answer;
          setMessages(current => [...current.slice(0, -1), { role: "assistant", content: partial }]);
        }
        if (!answer) setMessages(current => current.slice(0, -1));
      } else {
        const response = await fetch("/api/public/guest-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang: "pt", messages: next.slice(-12) }),
        });
        const result = await response.json().catch(() => ({}));
        if (response.status === 402) { setNotice("LIMIT"); return; }
        if (!response.ok) throw new Error("Não foi possível responder agora. Tente novamente.");
        answer = typeof result.text === "string" ? result.text : "";
        if (answer) setMessages(current => [...current, { role: "assistant", content: answer }]);
        if (result.limitReached === true) setNotice("LIMIT");
      }
      if (answer) speak(answer);
      else setNotice(current => current || "A resposta veio vazia. Tente enviar novamente.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Falha de conexão. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  function toggleMic() {
    if (recording) { recognitionRef.current?.stop(); setRecording(false); return; }
    const w = window as Window & { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any };
    const Api = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Api) { setNotice("Seu navegador não oferece ditado por voz. Use o teclado."); return; }
    try {
      const recognition = new Api();
      recognitionRef.current = recognition;
      recognition.lang = "pt-BR"; recognition.interimResults = false; recognition.continuous = false;
      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results as any[]).map((r: any) => r[0]?.transcript || "").join(" ");
        setDraft(current => [current, transcript].filter(Boolean).join(" ").slice(0, 2000));
      };
      recognition.onerror = () => { setRecording(false); setNotice("Não foi possível usar o microfone. Verifique a permissão do navegador."); };
      recognition.onend = () => setRecording(false);
      recognition.start(); setRecording(true);
    } catch {
      setRecording(false);
    }
  }

  const popup = open && (
    <div className="chq-chat__backdrop" onClick={() => setOpen(false)}>
      <section className="chq-chat__window" role="dialog" aria-modal="true" aria-label="Conversa com o Chequetto" onClick={e => e.stopPropagation()}>
        <header className="chq-chat__head">
          <img src={AVATAR} alt="" />
          <div className="chq-chat__head-text">
            <strong>Chequetto</strong>
            <small>Tire suas dúvidas · resposta em segundos</small>
          </div>
          <button type="button" className="chq-chat__icon chq-chat__close" onClick={() => setOpen(false)} aria-label="Fechar conversa"><X size={20} /></button>
        </header>

        <div className="chq-chat__messages" ref={listRef} aria-live="polite">
          <div className="chq-chat__msg chq-chat__msg--assistant">{WELCOME}</div>
          {messages.length === 0 && (
            <div className="chq-chat__quick">
              {QUICK.map(q => (
                <button key={q} type="button" onClick={() => void sendMessage(q)} disabled={busy}>{q}</button>
              ))}
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`chq-chat__msg chq-chat__msg--${m.role}`}>{m.content}</div>
          ))}
          {busy && <div className="chq-chat__typing" aria-label="Chequetto está digitando"><i /><i /><i /></div>}
          {notice && (
            <div className="chq-chat__notice" role="status">
              {notice === "LIMIT"
                ? <>Você usou as mensagens gratuitas de hoje. <a href="/auth?mode=up">Crie sua conta</a> para continuar conversando.</>
                : notice}
            </div>
          )}
        </div>

        <form className="chq-chat__composer" onSubmit={e => { e.preventDefault(); void sendMessage(); }}>
          <textarea
            ref={inputRef}
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void sendMessage(); } }}
            placeholder={recording ? "Pode falar, estou ouvindo…" : "Escreva sua pergunta…"}
            aria-label="Digite sua mensagem"
            maxLength={2000}
            rows={1}
          />
          <button type="button" className={`chq-chat__icon chq-chat__mic ${recording ? "is-on" : ""}`} onClick={toggleMic} aria-label={recording ? "Parar ditado" : "Falar pelo microfone"}><Mic size={20} /></button>
          <button type="submit" className="chq-chat__icon chq-chat__send" disabled={busy || !draft.trim()} aria-label="Enviar mensagem"><Send size={18} /></button>
        </form>
      </section>
    </div>
  );

  return (
    <>
      <button type="button" className={`vendor-image-page__hotspot vendor-image-page__sound ${sound ? "is-on" : ""}`} onClick={toggleSound} aria-pressed={sound} aria-label={sound ? "Desligar voz das respostas" : "Ligar voz das respostas"} />

      <button type="button" className="chq-chat__launcher" onClick={() => setOpen(true)} aria-label="Conversar com o Chequetto">
        <img className="chq-chat__launcher-avatar" src={AVATAR} alt="" />
        <span className="chq-chat__launcher-text">
          <strong>Chequetto</strong>
          <small>Tire suas dúvidas · resposta em segundos</small>
        </span>
        <span className="chq-chat__launcher-cta">Conversar com o Chequetto</span>
      </button>

      {mounted && popup ? createPortal(popup, document.body) : null}
    </>
  );
}
