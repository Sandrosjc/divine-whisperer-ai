import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Mic, MicOff, Send, Settings, Volume2, VolumeX, LayoutDashboard } from "lucide-react";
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
  const [listening, setListening] = useState(false);
  const recRef = useRef<any>(null);
  const micWantedRef = useRef(false);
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
    const draft = sessionStorage.getItem("chq-prompt");
    if (draft) { setInput(draft); sessionStorage.removeItem("chq-prompt"); }
  }, []);
  useEffect(() => {
    taRef.current?.focus();
  }, [busy]);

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

  function toggleMic() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      toast.error("Este navegador não oferece reconhecimento de voz. Use a versão atual do Google Chrome ou Microsoft Edge.");
      return;
    }

    if (micWantedRef.current) {
      micWantedRef.current = false;
      setListening(false);
      try {
        recRef.current?.stop();
      } catch {
        // O navegador pode já ter encerrado a sessão.
      }
      return;
    }

    const rec = new SR();
    const speechLang = /^pt(?:-|$)/i.test(lang) ? "pt-BR" : lang;
    rec.lang = speechLang;
    rec.continuous = true;
    rec.interimResults = true;
    micWantedRef.current = true;
    recRef.current = rec;

    rec.onstart = () => setListening(true);
    rec.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0]?.transcript ?? "")
        .join("");
      setInput(transcript);
    };
    rec.onerror = (event: any) => {
      micWantedRef.current = false;
      setListening(false);
      const messages: Record<string, string> = {
        "not-allowed": "Acesso ao microfone bloqueado. Autorize o microfone nas permissões do site.",
        "service-not-allowed": "O navegador bloqueou o serviço de reconhecimento de voz.",
        "audio-capture": "Nenhum microfone foi encontrado. Verifique a entrada de áudio do computador.",
        "no-speech": "Nenhuma fala foi detectada. Verifique o microfone e tente novamente.",
        "network": "O reconhecimento de voz não conseguiu conectar ao serviço. Verifique a internet e tente novamente.",
        "language-not-supported": "O idioma selecionado não é aceito pelo reconhecimento de voz.",
        "aborted": "O reconhecimento de voz foi interrompido."
      };
      toast.error(messages[event.error] ?? `Falha no reconhecimento de voz: ${event.error ?? "erro desconhecido"}.`);
    };
    rec.onend = () => {
      if (!micWantedRef.current) {
        setListening(false);
        return;
      }
      // Alguns navegadores encerram a sessão após pausas curtas.
      try {
        rec.start();
      } catch {
        micWantedRef.current = false;
        setListening(false);
        toast.error("O navegador encerrou o reconhecimento. Clique no microfone para iniciar novamente.");
      }
    };

    try {
      rec.start();
      // Mostra imediatamente o estado ativo; onstart confirma a inicialização.
      setListening(true);
    } catch (error) {
      micWantedRef.current = false;
      setListening(false);
      const message = error instanceof Error && error.name === "NotAllowedError"
        ? "Acesso ao microfone bloqueado. Autorize o microfone nas permissões do site."
        : "Não foi possível iniciar o reconhecimento. Verifique as permissões e se outro aplicativo está usando o microfone.";
      toast.error(message);
    }
  }

  const p = me.data;
  const plan = p?.profile?.plan ?? "trial";

  return (
    <div className="flex h-screen flex-col">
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

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
          {msgs.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-ee-sm bg-primary px-4 py-2.5 text-primary-foreground">{m.content}</div>
              </div>
            ) : (
              <div key={m.id} className="flex gap-3">
                <div className="mt-1 shrink-0"><Logo size={26} /></div>
                <div className="prose-chq min-w-0 flex-1">
                  {m.content ? <><ReactMarkdown>{m.content}</ReactMarkdown>{!busy && <ShareActions text={m.content} />}</> : <p className="animate-pulse text-muted-foreground">{t("thinking")}</p>}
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
            {limitNotice === "paid"
              ? "Você aproveitou bastante o Chequetto hoje! 💛 Atingimos o limite do seu plano por hoje. Estamos cuidando de tudo com carinho para oferecer uma experiência cada vez melhor. Sua cota será renovada amanhã. Obrigado por confiar no Chequetto! 💛"
              : "Foi um prazer enorme conversar com você hoje! 💛 Para continuar nossa conversa sem pausas e com ainda mais profundidade, conheça nossos planos de membro ou, se preferir, conversamos novamente amanhã."}
          </p>
          <Button asChild className="border-gold/50 bg-gold font-medium text-black hover:bg-gold/90">
            <Link to="/plans">Conhecer nossos planos</Link>
          </Button>
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="border-t p-3">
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
            className="max-h-40 min-h-10 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
          />
          <Button type="button" variant="ghost" size="icon" onClick={toggleMic} aria-label={listening ? "Parar ditado por voz" : "Iniciar ditado por voz"} title={listening ? "Parar ditado por voz" : "Iniciar ditado por voz"} className={listening ? "bg-red-600 text-white hover:bg-red-700 hover:text-white" : "text-muted-foreground"}>
            {listening ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          </Button>
          <Button type="submit" size="icon" disabled={busy || !input.trim() || !!limitNotice} aria-label={t("send")}><Send className="h-4 w-4" /></Button>
        </div>
      </form>
    </div>
  );
}
