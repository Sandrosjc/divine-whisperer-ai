import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { getHistory, getMe } from "@/lib/app.functions";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Logo } from "@/components/Logo";
import { ShareActions } from "@/components/ShareActions";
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

function Chat() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: useServerFn(getMe) });
  const history = useQuery({ queryKey: ["history"], queryFn: useServerFn(getHistory) });
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [limitNotice, setLimitNotice] = useState<"free" | "paid" | null>(null);
  const [isRecipesJourney, setIsRecipesJourney] = useState(false);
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
      qc.invalidateQueries({ queryKey: ["me"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  const p = me.data;
  const plan = p?.profile?.plan ?? "trial";
  const isFreePlan = plan === "trial" || plan === "free";

  return (
    <div className="chq-chat flex h-screen flex-col">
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
          <Button type="submit" size="icon" className="h-12 w-12 min-h-12 min-w-12" disabled={busy || !input.trim() || !!limitNotice} aria-label={t("send")}><Send className="h-4 w-4" /></Button>
        </div>
      </form>
    </div>
  );
}
