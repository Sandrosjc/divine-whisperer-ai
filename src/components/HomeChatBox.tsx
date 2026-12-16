import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Mic, Send, X } from "lucide-react";

type ChatMessage = { role: "user" | "assistant"; content: string };

const URL_RE = /(https?:\/\/[^\s<>"')]*[^\s<>"').,;:!?])/g;

/** Mostra links como clicáveis nas respostas do assistente (WhatsApp vira botão de texto). */
function renderAssistantText(text: string) {
  return text.split(URL_RE).map((part, i) => {
    if (!/^https?:\/\//.test(part)) return part;
    const label = /^https?:\/\/wa\.me\//.test(part) ? "Falar com o Sandro no WhatsApp" : part;
    return (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer">
        {label}
      </a>
    );
  });
}

const AVATAR = "/images/sandro-chequetto-ai.webp";
const WHATSAPP_URL = "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Gostaria%20de%20conhecer%20melhor%20a%20Chequetto%20AI.";
const VIDEO_URL = "";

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
    const message = value.trim();
    if (busy || !message) return;
    const next = [...messages, { role: "user" as const, content: message }];
    setMessages(next); setDraft(""); setNotice(""); setBusy(true); setOpen(true);
    try {
      const response = await fetch("/api/public/sales-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang: "pt", messages: next }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Não foi possível responder agora. Tente novamente.");
      const answer = typeof result.text === "string" ? result.text : "";
      if (answer) setMessages(current => [...current, { role: "assistant", content: answer }]);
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
            <small>Converse à vontade · sem limite de mensagens</small>
          </div>
          <button type="button" className="chq-chat__icon chq-chat__close" onClick={() => setOpen(false)} aria-label="Fechar conversa"><X size={20} /></button>
        </header>

        <div className="chq-chat__messages" ref={listRef} aria-live="polite">
          <div className="chq-chat__msg chq-chat__msg--assistant">
            <p>Olá! Sou o Sandro, programador oficial da Chequetto IA.</p>
            <p>Conte-me sobre seu negócio. Estou aqui para conversar e esclarecer suas dúvidas.</p>
            <p>Prefere conhecer a plataforma primeiro? <a href={VIDEO_URL || "#video-indisponivel"} onClick={event => { if (!VIDEO_URL) { event.preventDefault(); window.alert("O endereço do vídeo explicativo ainda precisa ser configurado."); } }} target={VIDEO_URL ? "_blank" : undefined} rel={VIDEO_URL ? "noopener noreferrer" : undefined}>Assista ao vídeo explicativo.</a></p>
            <p>Se quiser conversar diretamente com a gente ou marcar uma reunião, chame pelo <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">WhatsApp</a>.</p>
            <p>Vamos continuar nossa conversa?</p>
          </div>
          {messages.map((m, i) => (
            <div key={i} className={`chq-chat__msg chq-chat__msg--${m.role}`}>{m.role === "assistant"
                ? renderAssistantText(m.content)
                : m.content}</div>
          ))}
          {busy && <div className="chq-chat__typing" aria-label="Chequetto está digitando"><i /><i /><i /></div>}
          {notice && (
            <div className="chq-chat__notice" role="status">
              {notice}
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
          <small>Converse à vontade · sem limite de mensagens</small>
        </span>
        <span className="chq-chat__launcher-cta">Conversar com o Chequetto</span>
      </button>

      {mounted && popup ? createPortal(popup, document.body) : null}
    </>
  );
}
