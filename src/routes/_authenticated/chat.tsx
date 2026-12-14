import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Mic, MicOff, Send, Settings, Volume2, VolumeX, LayoutDashboard, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { getHistory, getMe } from "@/lib/app.functions";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Logo } from "@/components/Logo";
import { ShareActions } from "@/components/ShareActions";
import { LanguageSelect } from "@/components/LanguageSelect";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({
    meta: [
      { title: "Chat — Chequetto" },
      { name: "description", content: "Talk with Chequetto, your AI partner for life." },
      { property: "og:title", content: "Chat — Chequetto" },
      { property: "og:description", content: "Talk with Chequetto." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Chat,
});

type Msg = { id: string; role: string; content: string };

function speak(text: string, lang: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const clean = text.replace(/[\p{Extended_Pictographic}\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, "").replace(/[#*_\x60>\[\]()~-]/g, "").trim();
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = lang;
  u.rate = 0.95;
  u.pitch = 0.95;
  const voices = window.speechSynthesis.getVoices();
  const ptBrVoices = voices.filter((v) => v.lang.toLowerCase() === "pt-br");
  const preferredPtBr = ptBrVoices.find((v) => /neural|natural|antonio|google/i.test(v.name));
  const exactLang = voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase());
  const languageVoice = voices.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase()));
  const preferred = lang.toLowerCase().startsWith("pt") ? preferredPtBr : undefined;
  const v = preferred ?? exactLang ?? languageVoice ?? ptBrVoices[0];
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}

function Chat() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: useServerFn(getMe) });
  const history = useQuery({ queryKey: ["history"], queryFn: useServerFn(getHistory) });
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState(false);
  const [limitNotice, setLimitNotice] = useState<"free" | "paid" | null>(null);
  const [isRecipesJourney, setIsRecipesJourney] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (me.data && !me.data.profile?.onboarded) navigate({ to: "/onboarding" });
  }, [me.data, navigate]);
  useEffect(() => {
    if (history.data) setMsgs(history.data as Msg[]);
  }, [history.data]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);
  useEffect(() => {
    setIsRecipesJourney(sessionStorage.getItem("chq-vertical") === "recipes");
    const draft = sessionStorage.getItem("chq-prompt");
    if (draft) { setInput(draft); sessionStorage.removeItem("chq-prompt"); }
  }, []);
  useEffect(() => {
    taRef.current?.focus();
  }, [busy]);
  useEffect(() => () => {
    try { recorderRef.current?.stop(); } catch { /* gravação já encerrada */ }
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setInput("");
    setBusy(true);
    const aid = crypto.randomUUID();
    setMsgs((m) => [...m, { id: crypto.randomUUID(), role: "user", content: message }, { id: aid, role: "assistant", content: "" }]);
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` },
        body: JSON.stringify({ message, language: lang }),
      });
      if (!res.ok || !res.body) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        const msg = err.error ?? "Error";
        if (msg === "DAILY_LIMIT") {
          const plan = p?.profile?.plan ?? "trial";
          setLimitNotice(plan === "trial" || plan === "free" ? "free" : "paid");
          setMsgs((m) => m.filter((x) => x.id !== aid));
          return;
        }
        setMsgs((m) => m.map((x) => (x.id === aid ? { ...x, content: `> ${msg}` } : x)));
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let full = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        full += dec.decode(value, { stream: true });
        setMsgs((m) => m.map((x) => (x.id === aid ? { ...x, content: full } : x)));
      }
      if (voice && full) speak(full, lang);
      qc.invalidateQueries({ queryKey: ["me"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  async function toggleMic() {
    if (transcribing) return;
    const activeRecorder = recorderRef.current;
    if (activeRecorder?.state === "recording") {
      activeRecorder.stop();
      setListening(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Este navegador não permite gravar áudio. Atualize o navegador ou use Chrome, Edge ou Safari recentes.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];

      const supportedTypes = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
      const mimeType = supportedTypes.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        toast.error("O navegador teve um problema ao gravar o áudio. Tente novamente.");
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        if (streamRef.current === stream) streamRef.current = null;
        if (recorderRef.current === recorder) recorderRef.current = null;

        const audio = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        audioChunksRef.current = [];
        if (audio.size < 1000) {
          toast.error("Não recebemos áudio suficiente. Fale por alguns segundos e tente novamente.");
          return;
        }

        setTranscribing(true);
        try {
          const { data } = await supabase.auth.getSession();
          if (!data.session?.access_token) throw new Error("Sua sessão expirou. Entre novamente para transcrever.");
          const form = new FormData();
          form.append("audio", audio, audio.type.includes("mp4") ? "voice.mp4" : audio.type.includes("ogg") ? "voice.ogg" : "voice.webm");
          form.append("language", /^pt(?:-|$)/i.test(lang) ? "pt" : lang.slice(0, 2));
          const response = await fetch("/api/transcribe", {
            method: "POST",
            headers: { Authorization: `Bearer ${data.session.access_token}` },
            body: form,
          });
          const payload = await response.json().catch(() => ({})) as { text?: string; error?: string };
          if (!response.ok || !payload.text?.trim()) {
            throw new Error(payload.error || "Não foi possível transcrever o áudio. Tente novamente.");
          }
          const transcript = payload.text.trim();
          setInput((previous) => previous.trim() ? `${previous.trim()} ${transcript}` : transcript);
          toast.success("Voz transcrita. Confira o texto antes de enviar.");
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Falha ao enviar o áudio para transcrição.");
        } finally {
          setTranscribing(false);
        }
      };

      recorder.start(1000);
      setListening(true);
    } catch (error) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      const name = error instanceof Error ? error.name : "";
      const message = name === "NotAllowedError" || name === "PermissionDeniedError"
        ? "Acesso ao microfone bloqueado. Autorize o microfone nas permissões do site."
        : name === "NotFoundError"
          ? "Nenhum microfone foi encontrado no dispositivo."
          : name === "NotReadableError"
            ? "O microfone está ocupado por outro aplicativo. Feche-o e tente novamente."
            : "Não foi possível iniciar a gravação. Verifique as permissões do microfone.";
      toast.error(message);
      setListening(false);
    }
  }

  const p = me.data;
  const plan = p?.profile?.plan ?? "trial";
  const isFreePlan = plan === "trial" || plan === "free";

  return (
    <div className="chq-chat flex h-screen flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <Logo size={30} />
          <span className="font-display text-xl font-semibold">Chequetto</span>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSelect />
          <Button variant="ghost" size="icon" aria-label={voice ? t("voiceOn") : t("voiceOff")} onClick={() => { setVoice(!voice); window.speechSynthesis?.cancel(); }}>
            {voice ? <Volume2 className="h-4 w-4 text-gold" /> : <VolumeX className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" asChild aria-label={t("dashboard")}><Link to="/dashboard"><LayoutDashboard className="h-4 w-4" /></Link></Button>
          <Button variant="ghost" size="icon" asChild aria-label={t("settings")}><Link to="/settings"><Settings className="h-4 w-4" /></Link></Button>
        </div>
      </header>

      {isFreePlan && (
        <div className="border-b border-gold/20 bg-gold/5 px-4 py-2.5">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="rounded border border-gold/30 bg-gold/15 px-2 py-0.5 font-medium text-gold">
                Plano Gratuito
              </span>
              <span className="text-muted-foreground">
                Desenvolva seus projetos sem esquecimento, com memória contínua e respostas completas.
              </span>
            </div>
            <Link to={isRecipesJourney ? "/receitas" : "/plans"} className="font-medium text-gold transition hover:underline">
              {isRecipesJourney ? "Conhecer Chequetto Receitas →" : "Conhecer planos completos →"}
            </Link>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
          {msgs.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-ee-sm bg-slate-100 border border-slate-200/80 px-4 py-2.5 text-base font-medium leading-relaxed text-slate-900 shadow-sm">{m.content}</div>
              </div>
            ) : (
              <div key={m.id} className="flex gap-3">
                <div className="mt-1 shrink-0"><Logo size={26} /></div>
                <div className="prose-chq min-w-0 flex-1">
                  {m.content ? <ReactMarkdown>{m.content}</ReactMarkdown> : <p className="animate-pulse text-muted-foreground">{t("thinking")}</p>}
                </div>
              </div>
            ),
          )}
          <div ref={endRef} />
        </div>
      </div>

      {limitNotice && (
        <div className="mx-auto max-w-3xl border-t border-gold/30 bg-card/60 p-5 text-center text-sm rounded-lg my-2">
          <p className="mb-3 text-muted-foreground">
            {isRecipesJourney
              ? limitNotice === "paid"
                ? "Você atingiu o limite diário do seu plano Chequetto Receitas. Sua cota será renovada amanhã; até lá, você pode consultar o e-book e os recursos já liberados."
                : "Seu limite diário de experimentação foi alcançado. Amanhã você pode voltar gratuitamente ou liberar a experiência completa de Receitas: cozinha, casa, economia e gestão de pequenos negócios em uma só assinatura."
              : limitNotice === "paid"
                ? "Você aproveitou bastante o Chequetto hoje! 💛 Atingimos o limite do seu plano por hoje. Estamos cuidando de tudo com carinho para oferecer uma experiência cada vez melhor. Sua cota será renovada amanhã. Obrigado por confiar no Chequetto! 💛"
                : "Você chegou ao limite de mensagens gratuitas de hoje! 😊 Que tal conhecer nossos planos e descobrir tudo o que o Chequetto pode fazer por você? Amanhã você poderá voltar a conversar gratuitamente. Será sempre um prazer receber você por aqui! 💛"}
          </p>
          <Button asChild className="border-[#0F172A] bg-[#0F172A] font-medium text-white hover:bg-[#1E293B]">
            <Link to={isRecipesJourney ? "/receitas#assinar" : "/plans"}>{isRecipesJourney ? "Assinar Chequetto Receitas →" : "Conhecer planos completos →"}</Link>
          </Button>
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="border-t p-3">
        <ShareActions messages={msgs} />
        <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border bg-card p-2 focus-within:ring-1 focus-within:ring-ring">
          <Textarea
            ref={taRef}
            autoFocus
            rows={1}
            value={input}
            placeholder={limitNotice ? "Limite diário atingido" : t("placeholder")}
            disabled={!!limitNotice}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            className="max-h-40 min-h-12 resize-none border-0 bg-transparent text-base shadow-none focus-visible:ring-0"
          />
          <Button type="button" variant="ghost" size="icon" onClick={toggleMic} disabled={transcribing} aria-label={transcribing ? "Transcrevendo áudio" : listening ? "Parar gravação de voz" : "Iniciar gravação de voz"} title={transcribing ? "Transcrevendo áudio" : listening ? "Parar gravação de voz" : "Iniciar gravação de voz"} className={`h-12 w-12 min-h-12 min-w-12 ${listening ? "bg-red-600 text-white hover:bg-red-700 hover:text-white" : "text-muted-foreground"}`}>
            {transcribing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : listening ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          </Button>
          <Button type="submit" size="icon" className="h-12 w-12 min-h-12 min-w-12" disabled={busy || !input.trim() || !!limitNotice} aria-label={t("send")}><Send className="h-4 w-4" /></Button>
        </div>
      </form>
    </div>
  );
}
