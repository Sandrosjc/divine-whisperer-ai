import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { ArrowRight, Check, Loader2, LockKeyhole } from "lucide-react";
import { completeOnboarding } from "@/lib/app.functions";
import { onboardingSchema } from "@/lib/onboarding-schema";
import { useI18n } from "@/lib/i18n";
import { Logo } from "@/components/Logo";
import { LanguageSelect } from "@/components/LanguageSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import sculpture from "@/assets/chequetto-sculpture.jpg";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppDatabase } from "@/lib/app-database";

const appSupabase = supabase as SupabaseClient<AppDatabase>;

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({ meta: [
    { title: "Your beginning — Chequetto" }, { name: "description", content: "Create your personal Chequetto profile and receive a welcome made for you." },
    { property: "og:title", content: "Your beginning — Chequetto" }, { property: "og:description", content: "Create your personal profile and meet Chequetto." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: Onboarding,
});
function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const gold = getComputedStyle(document.documentElement).getPropertyValue("--gold").trim();
  confetti({ particleCount: 130, spread: 100, origin: { y: 0.6 }, colors: [gold], disableForReducedMotion: true });
}
function Onboarding() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const run = useServerFn(completeOnboarding);
  const [form, setForm] = useState({ fullName: "", age: "" });
  const [savedName, setSavedName] = useState(false);
  const [busy, setBusy] = useState(false);
  const [greeting, setGreeting] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [hasPendingCheckout, setHasPendingCheckout] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  useEffect(() => {
    setHasPendingCheckout(!!sessionStorage.getItem("chq-pending-checkout"));
    let active = true;
    async function restoreExistingDetails() {
      const [{ data: userResult }, { data: sessionResult }] = await Promise.all([
        supabase.auth.getUser(),
        supabase.auth.getSession(),
      ]);
      if (!active) return;
      const user = userResult.user ?? sessionResult.session?.user;
      if (!user) return;

      const { data: profile } = await appSupabase
        .from("profiles")
        .select("full_name, age, onboarded")
        .eq("id", user.id)
        .maybeSingle();
      if (!active) return;
      if (profile?.onboarded === true) {
        const next = sessionStorage.getItem("chq-next");
        if (next === "recipes") { sessionStorage.removeItem("chq-next"); navigate({ to: "/receitas", replace: true }); }
        else navigate({ to: "/chat", replace: true });
        return;
      }

      const metadataName =
        typeof user.user_metadata?.["full_name"] === "string" ? user.user_metadata["full_name"] :
        typeof user.user_metadata?.["name"] === "string" ? user.user_metadata["name"] : "";
      const existingName = profile?.full_name?.trim() || metadataName.trim();
      const existingAge = profile?.age != null ? String(profile.age) : "";
      if (existingName || existingAge) {
        setForm((current) => ({
          fullName: current.fullName || existingName,
          age: current.age || existingAge,
        }));
      }
      setSavedName(!!profile?.full_name?.trim());
    }
    void restoreExistingDetails();
    return () => { active = false; };
  }, []);
  const progress = (form.fullName.trim() ? 1 : 0) + (form.age.trim() ? 1 : 0);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    let guestMessages: { role: "user" | "assistant"; content: string }[] = [];
    try {
      const saved = sessionStorage.getItem("chq-guest-transcript");
      if (saved) {
        const transcript = JSON.parse(saved) as { role?: string; text?: string }[];
        guestMessages = transcript.slice(-12).flatMap<{ role: "user" | "assistant"; content: string }>((m) => {
          if (typeof m.text !== "string" || !m.text.trim()) return [];
          if (m.role === "me") return [{ role: "user" as const, content: m.text.slice(0, 6000) }];
          if (m.role === "chq") return [{ role: "assistant" as const, content: m.text.slice(0, 6000) }];
          return [];
        });
      }
    } catch { guestMessages = []; }
    const parsed = onboardingSchema.safeParse({ ...form, age: Number(form.age), language: lang, referralId: sessionStorage.getItem("chq-referral") || undefined, guestMessages });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check your details."); return; }
    setError(""); setBusy(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user?.id) throw new Error("Sua sessão expirou. Entre novamente para concluir o cadastro.");
      const { error: profileError } = await appSupabase.from("profiles").update({
        full_name: form.fullName.trim(),
        age: Number(form.age),
        onboarded: true,
      }).eq("id", authData.user.id);
      if (profileError) throw profileError;

      const result = await run({ data: parsed.data });
      await qc.invalidateQueries({ queryKey: ["me"] });
      sessionStorage.removeItem("chq-guest-transcript");
      sessionStorage.removeItem("chq-referral");
      setGreeting(result.greeting); celebrate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível concluir seu cadastro. Seus dados continuam preenchidos; tente novamente.");
    } finally { setBusy(false); }
  }
  if (greeting) return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-12 md:py-16">
      <div className="mb-8 flex items-center justify-between"><Logo size={42} /><LanguageSelect /></div>
      <p className="flex items-center gap-2 text-sm text-sage"><Check size={17} />{t("profileReady")}</p>
      <h1 className="mt-5 text-5xl font-semibold">{t("welcome", { name: form.fullName.split(" ")[0] ?? "" })}</h1>
      <p className="mt-3 text-sm text-muted-foreground">{t("completionSub")}</p>
      <article className="prose-chq mt-8 border-y py-6"><ReactMarkdown>{greeting}</ReactMarkdown></article>
      <Button size="lg" className="mt-8 gap-3" disabled={paymentBusy} onClick={async () => {
        if (!hasPendingCheckout) {
          const next = sessionStorage.getItem("chq-next");
          if (next === "recipes") { sessionStorage.removeItem("chq-next"); navigate({ to: "/receitas", replace: true }); }
          else navigate({ to: "/chat", replace: true });
          return;
        }
        setPaymentBusy(true);
        try {
          const raw = sessionStorage.getItem("chq-pending-checkout");
          if (!raw) throw new Error("Não encontramos o plano escolhido. Volte à página de planos e selecione novamente.");
          const pending = JSON.parse(raw) as {
            plan?: string;
            planId?: string;
            billingPeriod?: string;
            paymentMethod?: "CREDIT_CARD" | "PIX" | "BOLETO";
            cpfCnpj?: string;
          };
          if (!pending.plan || !pending.planId || !["monthly", "quarterly", "annual"].includes(pending.billingPeriod ?? "") || !pending.paymentMethod) {
            throw new Error("A contratação está incompleta. Volte à página de planos e escolha novamente a forma de pagamento.");
          }
          const { data: sessionData } = await supabase.auth.getSession();
          const session = sessionData.session;
          if (!session) throw new Error("Sua sessão expirou. Entre novamente para continuar o pagamento.");
          const document = (pending.cpfCnpj ?? "").replace(/\D/g, "");
          if (pending.paymentMethod !== "CREDIT_CARD" && document.length !== 11 && document.length !== 14) {
            const params = new URLSearchParams({ detail: pending.planId, billingPeriod: pending.billingPeriod ?? "" });
            window.location.assign(`/plans?${params.toString()}`);
            return;
          }
          const response = await fetch("/api/billing/checkout", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({
              plan: pending.plan,
              billingPeriod: pending.billingPeriod,
              paymentMethod: pending.paymentMethod,
              ...(pending.paymentMethod !== "CREDIT_CARD" ? { cpfCnpj: document } : {}),
            }),
          });
          const result = await response.json().catch(() => ({})) as { checkoutUrl?: string; paymentUrl?: string; error?: string };
          const destination = result.checkoutUrl ?? result.paymentUrl;
          if (!response.ok || !destination) {
            if (result.error === "onboarding_required") {
              throw new Error("O cadastro ainda não foi confirmado pelo servidor. Seus dados foram mantidos; não vamos reiniciar o cadastro. Tente novamente em instantes.");
            }
            if (result.error === "payment_not_configured") throw new Error("O pagamento ainda não está configurado no servidor.");
            if (result.error === "first_payment_not_ready") throw new Error("O Asaas está preparando a primeira cobrança. Tente novamente em instantes.");
            throw new Error("Não foi possível abrir o pagamento no Asaas. Tente novamente.");
          }
          sessionStorage.removeItem("chq-pending-checkout");
          window.location.assign(destination);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Não foi possível continuar para o pagamento.");
        } finally {
          setPaymentBusy(false);
        }
      }}>{paymentBusy ? <><Loader2 size={17} className="animate-spin" />Abrindo pagamento...</> : <>{hasPendingCheckout ? "Continuar para o pagamento" : "Ir para o chat"}<ArrowRight size={17} /></>}</Button>
    </main>
  );
  return (
    <main className="onboarding-layout">
      <section className="onboarding-art"><img src={sculpture} alt="Golden sculptural loop" width={1536} height={1024} /><div className="onboarding-art-shade absolute inset-0" /><div className="absolute bottom-16 start-12 end-12"><Logo size={46} /><h2 className="mt-6 max-w-md text-5xl leading-tight">{t("personalSpace")}</h2><p className="mt-5 max-w-sm text-sm leading-7 text-muted-foreground">{t("tagline")}</p></div></section>
      <section className="flex flex-col px-6 py-8 md:px-12"><header className="flex items-center justify-between"><span className="font-display text-2xl">Chequetto</span><LanguageSelect /></header>
        <form onSubmit={submit} className="mx-auto my-auto w-full max-w-md py-12">
          <div className="mb-8 flex items-center gap-3 text-xs"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">1</span><span>{t("detailsStep")}</span></div>
          <h1 className="text-4xl font-semibold">{t("onbTitle")}</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">{t("onbSub")}</p>
          <div className="mt-8 space-y-5">
            <div className="space-y-2"><Label htmlFor="full-name">{t("fullName")}</Label>{savedName ? <p className="flex h-12 items-center rounded-md border bg-muted/40 px-3 text-sm">{form.fullName}</p> : <Input id="full-name" autoComplete="name" required minLength={2} maxLength={120} placeholder={t("namePlaceholder")} disabled={busy} value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} className="h-12" />}</div>
            <div className="space-y-2"><Label htmlFor="age">{t("age")}</Label><Input id="age" type="number" inputMode="numeric" autoComplete="off" required min={5} max={120} step={1} placeholder={t("agePlaceholder")} disabled={busy} value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} className="h-12" /></div>
          </div>
          <p className="mt-5 text-end text-xs text-muted-foreground">{progress} / 2</p>
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          <Button type="submit" size="lg" className="mt-5 h-12 w-full gap-2" disabled={busy}>{busy ? <><Loader2 size={17} className="animate-spin" />{t("reading")}</> : <>{t("awaken")}<ArrowRight size={17} /></>}</Button>
          <p className="mt-5 flex gap-2 text-xs leading-6 text-muted-foreground"><LockKeyhole size={14} className="mt-1 shrink-0" />{t("privacyNote")}</p>
        </form>
      </section>
    </main>
  );
}
