import { Link } from "@tanstack/react-router";
import { ArrowUp, LogIn, Share2, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/Logo";
import { CosmicBurst } from "@/components/CosmicBurst";
import { ShareActions } from "@/components/ShareActions";
import { dailyPill, pickLang, soulText, type Lang } from "@/lib/soul-engine";
import { useI18n } from "@/lib/i18n";

type Msg = { role: "me" | "chq"; text: string };
const LOCK_CARD: Record<Lang, { message: string; tomorrow: string; button: string }> = {
  pt: {
    message: "Vamos guardar nossa conversa? Crie sua conta gratuita para salvar seu histórico e continuar de onde paramos.",
    tomorrow: "Se preferir, podemos conversar amanhã. Sem pressa.",
    button: "Salvar meu histórico",
  },
  en: {
    message: "Shall we keep our conversation? Create your free account to save your history and pick up where we left off.",
    tomorrow: "If you prefer, we can talk tomorrow. No rush.",
    button: "Save my history",
  },
  es: {
    message: "¿Guardamos nuestra conversación? Crea tu cuenta gratuita para guardar tu historial y continuar donde lo dejamos.",
    tomorrow: "Si lo prefieres, podemos hablar mañana. Sin prisa.",
    button: "Guardar mi historial",
  },
};

export function FirstContact() {
  const { setLang: setAppLanguage } = useI18n();
  const [lang, setLang] = useState<Lang>("en");
  const [name, setName] = useState("");
  const [draft, setDraft] = useState("");
  const [age, setAge] = useState("");
  const [ageN, setAgeN] = useState(0);
  const [burst, setBurst] = useState(false);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [quotaUnavailable, setQuotaUnavailable] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [ready, setReady] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("chq-lang");
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const geo = /Sao_Paulo|Fortaleza|Recife|Bahia|Manaus|Belem|Cuiaba|Lisbon|Luanda|Maputo/.test(tz) ? "pt" : /Madrid|Mexico|Bogota|Lima|Santiago|Buenos_Aires|Caracas|Montevideo|Asuncion|La_Paz|Guayaquil/.test(tz) ? "es" : undefined;
    setLang(saved === "pt" || saved === "es" || saved === "en" ? saved : pickLang(geo)); setReady(true);
  }, []);
  function chooseLang(l: Lang) { setLang(l); setAppLanguage(l); }
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, locked]);

  const t = soulText(lang);

  async function ask(n: string, a: number, history: Msg[]): Promise<{ text: string; locked: boolean; unavailable?: boolean }> {
    setBusy(true);
    try {
      const res = await fetch("/api/public/guest-chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: n, age: a, lang, messages: history.map(m => ({ role: m.role === "me" ? "user" : "assistant", content: m.text })).slice(-12) }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 402) return { text: "", locked: true };
      if (!res.ok) return { text: "", locked: true, unavailable: true };
      if (res.ok) {
        const exhausted = j.limitReached === true
          || (typeof j.remaining === "number" && j.remaining <= 0)
          || (typeof j.used === "number" && typeof j.limit === "number" && j.used >= j.limit);
        if (exhausted) return { text: typeof j.text === "string" ? j.text : "", locked: true };
        if (j.text) return { text: j.text as string, locked: false };
      }
    } catch { return { text: "", locked: true, unavailable: true }; } finally { setBusy(false); }
    return { text: "", locked: true, unavailable: true };
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim().slice(0, 2000); if (!text || busy || locked) return;
    setDraft("");
    const next = [...msgs, { role: "me" as const, text }];
    setMsgs(next);
    if (!msgs.some(m => m.role === "me")) setBurst(true);
    const result = await ask(name, ageN, next);
    if (result.text) setMsgs(m => [...m, { role: "chq", text: result.text }]);
    if (result.locked) setLocked(true);
    if (result.unavailable) setQuotaUnavailable(true);
  }
  async function share() {
    const data = { title: "Chequetto", text: t.shareText, url: "https://www.chequetto.online" };
    if (navigator.share) { try { await navigator.share(data); } catch { /* cancelled */ } }
    else await navigator.clipboard.writeText(`${data.text} ${data.url}`);
  }

  if (!ready) return <div className="flex min-h-screen items-center justify-center"><Logo size={48} /></div>;

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col px-4">
      {burst && <CosmicBurst name="Chequetto" onDone={() => setBurst(false)} />}
      <header className="flex flex-wrap items-center justify-between gap-3 py-4">
        <span className="flex items-center gap-2"><Logo size={30} /><span className="font-display text-2xl">Chequetto</span></span>
        <div className="flex items-center gap-1">{(["en", "pt", "es"] as Lang[]).map((l) => <Button key={l} variant="ghost" size="sm" type="button" onClick={() => chooseLang(l)} aria-label={l.toUpperCase()} aria-pressed={lang === l} className={`px-1.5 text-lg ${lang === l ? "bg-secondary ring-1 ring-gold" : "opacity-60 hover:opacity-100"}`}>{l === "en" ? "🇺🇸" : l === "pt" ? "🇧🇷" : "🇪🇸"}</Button>)}<Button variant="ghost" size="icon" aria-label={t.share} onClick={share}><Share2 size={18} /></Button><Button
    asChild
    size="sm"
    variant="outline"
    className="ms-2 border-gold/50 bg-gold/10 font-medium text-gold hover:bg-gold/20"
  >
    <Link to="/auth" search={{ mode: "in" }}>
      <LogIn size={15} className="mr-1.5 inline" />
      {lang === "pt" ? "Entrar" : lang === "es" ? "Entrar" : "Sign in"}
    </Link>
  </Button></div>
      </header>
      <div className="rounded-lg border border-gold/40 bg-card p-4"><p className="flex items-center gap-2 text-xs text-gold"><Sparkles size={14} />{t.pill}</p><p className="mt-2 text-sm">{dailyPill(lang)}</p></div>
      <div className="flex-1 space-y-4 py-6">
        {msgs.length === 0 && (
          <div className="flex flex-col items-center pt-16 text-center">
            <div className="animate-pulse"><Logo size={72} /></div>
            <h1 className="mt-6 font-display text-4xl text-gold md:text-5xl">Chequetto</h1>
            <p className="mt-3 text-sm text-muted-foreground">{t.say}</p>
            <div className="mt-4">
              <Link
                to="/auth"
                search={{ mode: "in" }}
                className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-card px-4 py-1.5 text-xs text-gold/90 transition-colors hover:border-gold hover:bg-gold/10 hover:text-gold"
              >
                <LogIn size={13} />
                <span>
                  {lang === "pt"
                    ? "Já tem uma conta? Clique aqui para entrar"
                    : lang === "es"
                    ? "¿Ya tienes cuenta? Inicia sesión aquí"
                    : "Already have an account? Sign in here"}
                </span>
              </Link>
            </div>
          </div>
        )}
        {msgs.map((m, i) => <div key={i} className={m.role === "me" ? "ms-auto max-w-[85%] rounded-lg bg-secondary px-4 py-3 text-sm" : "max-w-[90%] text-sm leading-7"}>{m.text}{m.role === "chq" && <ShareActions text={m.text} />}</div>)}
        {busy && <div className="flex gap-1 text-gold" aria-label="…"><span className="animate-pulse">✦</span><span className="animate-pulse [animation-delay:150ms]">✦</span><span className="animate-pulse [animation-delay:300ms]">✦</span></div>}
        {locked && <section className="rounded-lg border border-gold/40 bg-card p-4" role="status" aria-live="polite">
          {quotaUnavailable ? <>
            <p className="text-sm font-medium text-gold">{lang === "pt" ? "Não foi possível validar sua cota gratuita agora. Para proteger seu limite, o chat foi pausado. Tente novamente em instantes." : lang === "es" ? "No pudimos validar tu cuota gratuita. El chat se pausó para proteger tu límite. Inténtalo de nuevo más tarde." : "We couldn't validate your free quota. Chat is paused to protect your limit. Please try again shortly."}</p>
            <Button type="button" variant="outline" className="mt-3 w-full" onClick={() => window.location.reload()}>{lang === "pt" ? "Tentar novamente" : lang === "es" ? "Reintentar" : "Try again"}</Button>
          </> : <>
            <p className="text-sm font-medium text-gold">{LOCK_CARD[lang].message}</p>
            <Button asChild className="mt-3 w-full"><Link to="/auth">{LOCK_CARD[lang].button}</Link></Button>
            <p className="mt-2 text-center text-xs text-muted-foreground">{LOCK_CARD[lang].tomorrow}</p>
          </>}
        </section>}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="sticky bottom-0 bg-background pb-4">
        <div className="flex gap-2 rounded-lg border bg-card p-2"><Input value={draft} maxLength={2000} onChange={e => setDraft(e.target.value)} placeholder={t.say} disabled={locked || busy} className="border-0 bg-transparent shadow-none focus-visible:ring-0" /><Button size="icon" type="submit" aria-label="Send" disabled={locked || !draft.trim() || busy}><ArrowUp size={18} /></Button></div>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          {lang === "pt"
            ? "Crie sua conta gratuita para salvar e continuar nossas conversas com calma."
            : lang === "es"
            ? "Crea tu cuenta gratuita para guardar y continuar nuestras conversaciones con calma."
            : "Create your free account to save and continue our conversations at your own pace."}
        </p>
      </form>
    </main>
  );
}
