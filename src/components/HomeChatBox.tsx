import { useEffect, useRef, useState } from "react";
import { Paperclip, Mic, MicOff, ArrowUp, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type ChatMessage = { role: "user" | "assistant"; content: string };

export function HomeChatBox() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [recording, setRecording] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [messages, notice]);
  useEffect(() => () => recognitionRef.current?.stop(), []);

  async function sendMessage(value = draft) {
    let message = value.trim().slice(0, 2000);
    if (busy || (!message && !file)) return;
    if (file) {
      if (/\.(txt|md|csv|json|xml)$/i.test(file.name) || file.type.startsWith("text/")) {
        const contents = file.size <= 2 * 1024 * 1024 ? await file.text().catch(() => "") : "";
        message = [message, contents ? "Conteúdo do arquivo " + file.name + ":\n" + contents.slice(0, 3000) : "Arquivo selecionado: " + file.name].filter(Boolean).join("\n\n");
      } else {
        message = [message, "Arquivo selecionado: " + file.name + " (" + (file.type || "tipo não identificado") + ", " + (file.size / 1024 / 1024).toFixed(1) + " MB). O conteúdo binário não é transmitido por esta versão do chat; peça ao usuário uma descrição ou um link acessível."].filter(Boolean).join("\n\n");
      }
    }
    message = message.slice(0, 4800);
    const next = [...messages, { role: "user" as const, content: message }];
    setMessages(next); setDraft(""); setFile(null); setNotice(""); setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      let answer = "";
      if (data.session) {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
          body: JSON.stringify({ message, language: "pt" }),
        });
        if (response.status === 402) { setNotice("Você atingiu o limite de mensagens do seu plano. Consulte os planos para continuar."); return; }
        if (!response.ok) throw new Error("Não foi possível responder agora. Tente novamente.");
        answer = await response.text();
        const remaining = response.headers.get("X-Chequetto-Remaining");
        if (remaining !== null && Number(remaining) <= 0) setNotice("Você utilizou seu limite de mensagens disponível.");
      } else {
        const response = await fetch("/api/public/guest-chat", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang: "pt", messages: next.slice(-12).map(item => ({ role: item.role, content: item.content })) }),
        });
        const result = await response.json().catch(() => ({}));
        if (response.status === 402) { setNotice("Você atingiu o limite gratuito de mensagens. Entre ou conheça nossos planos para continuar."); return; }
        if (!response.ok) throw new Error("Não foi possível responder agora. Tente novamente.");
        answer = typeof result.text === "string" ? result.text : "";
        if (result.limitReached === true || (typeof result.remaining === "number" && result.remaining <= 0)) setNotice("Você utilizou seu limite gratuito de mensagens.");
      }
      if (answer) setMessages(current => [...current, { role: "assistant", content: answer }]);
      else setNotice(current => current || "A resposta veio vazia. Tente enviar novamente.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Falha de conexão. Tente novamente.");
    } finally { setBusy(false); }
  }

  function toggleMic() {
    if (recording) { recognitionRef.current?.stop(); setRecording(false); return; }
    const speech = window as Window & { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any };
    const Api = speech.SpeechRecognition || speech.webkitSpeechRecognition;
    if (!Api) { setNotice("Seu navegador não oferece ditado por voz. Use o teclado ou atualize o Chrome."); return; }
    try {
      const recognition = new Api(); recognitionRef.current = recognition;
      recognition.lang = "pt-BR"; recognition.interimResults = true; recognition.continuous = false;
      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results as any[]).map((item: any) => item[0]?.transcript || "").join(" ");
        setDraft(current => [current, transcript].filter(Boolean).join(" ").slice(0, 2000));
      };
      recognition.onerror = () => { setRecording(false); setNotice("Não foi possível acessar o microfone. Verifique a permissão do navegador."); };
      recognition.onend = () => setRecording(false);
      recognition.start(); setRecording(true); setNotice("");
    } catch { setRecording(false); setNotice("Não foi possível iniciar o microfone."); }
  }

  function pickFile(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] || null; event.target.value = "";
    if (!selected) return;
    if (selected.size > 25 * 1024 * 1024) { setNotice("O arquivo ultrapassa o limite de 25 MB."); return; }
    setFile(selected); setNotice("");
  }

  return (
    <section className="home-chat" aria-label="Chat da IA Chequetto">
      <div className="home-chat__messages" ref={listRef} aria-live="polite">
        {messages.map((item, index) => <div className={`home-chat__message home-chat__message--${item.role}`} key={index}>{item.content}</div>)}
        {busy && <div className="home-chat__status">Chequetto está respondendo…</div>}
      </div>
      {notice && <div className="home-chat__notice" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Fechar aviso"><X size={14} /></button></div>}
      <div className="home-chat__mobile-prompts">
        {["Como funciona o QR Code?", "Quais são os valores?", "Quero ser representante"].map(prompt => <button type="button" key={prompt} disabled={busy} onClick={() => void sendMessage(prompt)}>{prompt}</button>)}
      </div>
      <form className="home-chat__composer" onSubmit={event => { event.preventDefault(); void sendMessage(); }}>
        <input ref={fileRef} type="file" hidden onChange={pickFile} />
        <button className="home-chat__attach" type="button" aria-label="Anexar arquivo" onClick={() => fileRef.current?.click()}><Paperclip size={21} /></button>
        <button className="home-chat__upload" type="button" onClick={() => fileRef.current?.click()}>Subir arquivos</button>
        <div className="home-chat__input-wrap">
          {file && <span className="home-chat__file">{file.name}<button type="button" onClick={() => setFile(null)} aria-label="Remover arquivo"><X size={12} /></button></span>}
          <input value={draft} onChange={event => setDraft(event.target.value)} placeholder="Me conte sobre o seu negócio ou teste o Vendedor QR no Balcão e Online agora..." aria-label="Digite sua mensagem" maxLength={2000} />
        </div>
        <button className={`home-chat__mic ${recording ? "is-recording" : ""}`} type="button" aria-label={recording ? "Parar microfone" : "Ditado por voz"} onClick={toggleMic}>{recording ? <MicOff size={21} /> : <Mic size={21} />}</button>
        <button className="home-chat__send" type="submit" disabled={busy || (!draft.trim() && !file)} aria-label="Enviar mensagem"><ArrowUp size={22} /></button>
      </form>
    </section>
  );
}
