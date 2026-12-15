import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type ChatMessage = { role: "user" | "assistant"; content: string };

const PLACEHOLDER = "Me conte sobre o seu negócio ou teste o Vendedor QR no Balcão e Online agora...";
const QUICK = ["Como funciona o QR Code?", "Quais são os valores?", "Quero ser representante"];
const AVATAR = "/images/sandro-chequetto-ai.webp";

/**
 * Chat vendedor da página principal. Fica DENTRO da imagem: os botões desenhados
 * (clipe, Subir arquivos, microfone, enviar, chips, som) recebem áreas clicáveis
 * invisíveis; só o campo de texto é real. As respostas aparecem em um pop-up por cima.
 */
export function HomeChatBox() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [recording, setRecording] = useState(false);
  const [open, setOpen] = useState(false);
  const [sound, setSound] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, notice, busy, open]);
  useEffect(() => () => { recognitionRef.current?.stop(); window.speechSynthesis?.cancel(); }, []);

  function speak(text: string) {
    if (!sound || typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[*#_\`]/g, ""));
    u.lang = "pt-BR";
    window.speechSynthesis.speak(u);
  }

  function toggleSound() {
    setSound(current => {
      if (current) window.speechSynthesis?.cancel();
      return !current;
    });
  }

  async function buildMessage(text: string) {
    let message = text.trim().slice(0, 2000);
    if (!file) return message;
    const isText = /\.(txt|md|csv|json|xml)$/i.test(file.name) || file.type.startsWith("text/");
    if (isText) {
      const contents = file.size <= 2 * 1024 * 1024 ? await file.text().catch(() => "") : "";
      message = [message, contents ? \`Conteúdo do arquivo \${file.name}:\n\${contents.slice(0, 3000)}\` : \`Arquivo enviado: \${file.name}\`].filter(Boolean).join("\n\n");
    } else {
      message = [message, \`O cliente anexou o arquivo \${file.name} (\${file.type || "tipo não identificado"}). Peça que ele descreva o conteúdo ou cole o texto principal.\`].filter(Boolean).join("\n\n");
    }
    return message.slice(0, 4800);
  }

  async function sendMessage(value = draft) {
    if (busy || (!value.trim() && !file)) return;
    const message = await buildMessage(value);
    const next = [...messages, { role: "user" as const, content: message }];
    setMessages(next); setDraft(""); setFile(null); setNotice(""); setBusy(true); setOpen(true);
    try {
      const { data } = await supabase.auth.getSession();
      let answer = "";
      if (data.session) {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: \`Bearer \${data.session.access_token}\` },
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
    if (!Api) { setNotice("Seu navegador não oferece ditado por voz. Use o teclado."); setOpen(true); return; }
    try {
      const recognition = new Api();
      recognitionRef.current = recognition;
      recognition.lang = "pt-BR"; recognition.interimResults = false; recognition.continuous = false;
      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results as any[]).map((r: any) => r[0]?.transcript || "").join(" ");
        setDraft(current => [current, transcript].filter(Boolean).join(" ").slice(0, 2000));
      };
      recognition.onerror = () => { setRecording(false); setNotice("Não foi possível usar o microfone. Verifique a permissão do navegador."); setOpen(true); };
      recognition.onend = () => setRecording(false);
      recognition.start(); setRecording(true);
    } catch {
      setRecording(false);
    }
  }

  function pickFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] || null;
    event.target.value = "";
    if (!selected) return;
    if (selected.size > 25 * 1024 * 1024) { setNotice("O arquivo passa de 25 MB."); setOpen(true); return; }
    setFile(selected);
  }

  const lastAnswer = [...messages].reverse().find(m => m.role === "assistant")?.content ?? "";
  const preview = busy ? "Chequetto está digitando…" : lastAnswer;

  return (
    <>
      <button type="button" className={\`vendor-image-page__hotspot vendor-image-page__sound \${sound ? "is-on" : ""}\`} onClick={toggleSound} aria-pressed={sound} aria-label={sound ? "Desligar voz das respostas" : "Ligar voz das respostas"} />

      {QUICK.map((q, i) => (
        <button key={q} type="button" className={\`vendor-image-page__hotspot vendor-image-page__chip vendor-image-page__chip--\${i + 1}\`} disabled={busy} onClick={() => void sendMessage(q)} aria-label={q} />
      ))}

      <button type="button" className={\`vendor-image-page__hotspot vendor-image-page__preview \${preview ? "has-text" : ""}\`} onClick={() => setOpen(true)} aria-label="Abrir conversa com o Chequetto">
        {preview && <span className="home-chat__preview-text">{preview}</span>}
      </button>

      <input ref={fileRef} type="file" hidden accept=".txt,.md,.csv,.json,.xml,.pdf,image/*" onChange={pickFile} />
      <button type="button" className="vendor-image-page__hotspot vendor-image-page__clip" onClick={() => fileRef.current?.click()} aria-label="Anexar arquivo" />
      <button type="button" className="vendor-image-page__hotspot vendor-image-page__upload" onClick={() => fileRef.current?.click()} aria-label="Subir arquivos" />

      <form className="home-chat__field" onSubmit={e => { e.preventDefault(); void sendMessage(); }}>
        {file && (
          <span className="home-chat__file">{file.name}
            <button type="button" onClick={() => setFile(null)} aria-label="Remover arquivo"><X size={12} /></button>
          </span>
        )}
        <textarea
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void sendMessage(); } }}
          placeholder={recording ? "Pode falar, estou ouvindo…" : PLACEHOLDER}
          aria-label="Digite sua mensagem"
          maxLength={2000}
          rows={2}
        />
      </form>

      <button type="button" className={\`vendor-image-page__hotspot vendor-image-page__mic \${recording ? "is-on" : ""}\`} onClick={toggleMic} aria-label={recording ? "Parar ditado" : "Falar pelo microfone"} />
      <button type="button" className="vendor-image-page__hotspot vendor-image-page__send" onClick={() => void sendMessage()} disabled={busy} aria-label="Enviar mensagem" />

      {open && (
        <section className="home-chat__popup" role="dialog" aria-label="Conversa com o Chequetto">
          <header className="home-chat__head">
            <img src={AVATAR} alt="" />
            <div><strong>Chequetto</strong><small>● IA ao vivo — resposta em segundos</small></div>
            <button type="button" className="home-chat__close" onClick={() => setOpen(false)} aria-label="Fechar conversa"><X size={18} /></button>
          </header>
          <div className="home-chat__messages" ref={listRef} aria-live="polite">
            {messages.length === 0 && !busy && (
              <div className="home-chat__message home-chat__message--assistant">Olá! Sou o Chequetto, seu vendedor online. Me conte sobre o seu negócio que eu te mostro como vender pelo QR Code no balcão e online.</div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={\`home-chat__message home-chat__message--\${m.role}\`}>{m.content}</div>
            ))}
            {busy && <div className="home-chat__typing" aria-label="Chequetto está digitando"><i /><i /><i /></div>}
          </div>
          {notice && (
            <div className="home-chat__notice" role="status">
              {notice === "LIMIT"
                ? <>Você usou as mensagens gratuitas de hoje. <a href="/auth?mode=up">Crie sua conta</a> para continuar conversando.</>
                : notice}
            </div>
          )}
        </section>
      )}
    </>
  );
}
