import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import type { Session } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode?: "in" | "up"; next?: "recipes" | "trial" | "trial-checkout" } => ({ ...(search["mode"] === "in" || search["mode"] === "up" ? { mode: search["mode"] } : {}), ...(search["next"] === "trial-checkout" ? { next: "trial-checkout" as const } : {}), ...(search["next"] === "recipes" ? { next: "recipes" as const } : {}), ...(search["next"] === "trial" ? { next: "trial" as const } : {}) }),
  head: () => ({
    meta: [
      { title: "Sign in — Chequetto" },
      { name: "description", content: "Sign in or create your Chequetto account." },
      { property: "og:title", content: "Sign in — Chequetto" },
      { property: "og:description", content: "Sign in or create your Chequetto account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function authErrorMessage(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("weak") || normalized.includes("weak_password") || normalized.includes("password") && (normalized.includes("short") || normalized.includes("strength") || normalized.includes("at least"))) {
    return "Senha fraca. Use uma senha mais forte, com pelo menos 6 caracteres.";
  }
  if (normalized.includes("already registered") || normalized.includes("user already") || normalized.includes("already been registered")) {
    return "Esse e-mail já tem conta. Entre ou reenvie a confirmação.";
  }
  if (normalized.includes("invalid login credentials") || normalized.includes("invalid credentials")) {
    return "E-mail ou senha incorretos. Confira os dados e tente novamente.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Seu e-mail ainda não foi confirmado. Reenvie o link de confirmação.";
  }
  if (normalized.includes("rate limit") || normalized.includes("too many") || normalized.includes("over_email_send_rate_limit")) {
    return "Limite de envio de e-mails excedido. Aguarde alguns minutos e tente novamente.";
  }
  return "Não foi possível concluir. Confira os dados e tente novamente.";
}

function AuthPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [mode, setMode] = useState<"in" | "up">(search.mode ?? "up");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [canResend, setCanResend] = useState(false);
  const [currentSessionEmail, setCurrentSessionEmail] = useState<string | null>(null);
  useEffect(() => { setMode(search.mode ?? "up"); }, [search.mode]);

  const redirecting = useRef(false);
  useEffect(() => {
    // Preserva o identificador de indicação vindo de um link compartilhado.
    const params = new URLSearchParams(window.location.search);
    const referral = params.get("ref");
    if (referral && /^[0-9a-f-]{36}$/i.test(referral)) sessionStorage.setItem("chq-referral", referral);
    if (params.get("next") === "recipes") sessionStorage.setItem("chq-next", "recipes");
    if (params.get("next") === "trial") sessionStorage.setItem("chq-start-trial", "1");
    if (params.get("next") === "trial-checkout") sessionStorage.setItem("chq-next", "trial-checkout");

    async function continueAfterAuth(sessionFromEvent?: Session | null) {
      if (redirecting.current) return;
      const session = sessionFromEvent ?? (await supabase.auth.getSession()).data.session;
      if (!session) return;
      redirecting.current = true;

      const guestRaw = sessionStorage.getItem("chq-guest-transcript");
      if (guestRaw) {
        try {
          const transcript = JSON.parse(guestRaw) as { role?: string; text?: string }[];
          const rows = transcript.flatMap((m) => typeof m.text === "string" && m.text.trim() ? [{ user_id: session.user.id, role: m.role === "me" ? "user" : "assistant", content: m.text.slice(0, 6000) }] : []);
          if (rows.length) {
            const { error: historyError } = await supabase.from("chat_messages").insert(rows);
            if (historyError) console.warn("[auth] guest transcript transfer failed", historyError);
            // Keep a one-time copy for the chat screen to restore visibly after redirect.
          }
        } catch (error) { console.warn("[auth] invalid guest transcript", error); }
      }
      const userName = String(session.user.user_metadata?.["full_name"] ?? session.user.user_metadata?.["name"] ?? "").trim();
      if (userName) {
        const { error: profileError } = await supabase.from("profiles").upsert({ id: session.user.id, email: session.user.email ?? null, full_name: userName, onboarded: true }, { onConflict: "id" });
        if (profileError) console.warn("[auth] profile name sync failed", profileError);
      }
      // Cadastro e confirmação de e-mail não dependem mais do onboarding antigo.
      // Após autenticar, o destino padrão é sempre o chat.
      if (sessionStorage.getItem("chq-start-trial") === "1") {
        sessionStorage.removeItem("chq-start-trial");
        const trialResponse = await fetch("/api/billing/start-trial", {
          method: "POST",
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (!trialResponse.ok) {
          toast.error("Não foi possível iniciar o teste grátis. Entre na conta e tente novamente.");
          navigate({ to: "/plans", replace: true });
          return;
        }
        navigate({ to: "/", replace: true });
        return;
      }
      const next = sessionStorage.getItem("chq-next");
      if (next === "trial-checkout") {
        sessionStorage.removeItem("chq-next");
        navigate({ to: "/plans/teste", replace: true });
      } else if (next === "recipes") {
        sessionStorage.removeItem("chq-next");
        navigate({ to: "/receitas", replace: true });
      } else {
        navigate({ to: "/", replace: true });
      }
    }

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setCurrentSessionEmail(null);
        return;
      }
      if (event === "SIGNED_IN" && session) {
        setCurrentSessionEmail(null);
        void continueAfterAuth(session);
      }
    });
    void supabase.auth.getSession().then(({ data: sessionData }) => {
      const session = sessionData.session;
      if (!session) return;
      const oauthCallback = params.has("code") || window.location.hash.includes("access_token=");
      if (oauthCallback) {
        void continueAfterAuth(session);
      } else {
        setCurrentSessionEmail(session.user.email ?? "");
      }
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  async function resendConfirmation() {
    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      toast.error("Digite seu e-mail para reenviar a confirmação.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: normalizedEmail,
      options: { emailRedirectTo: window.location.origin + "/auth" },
    });
    setBusy(false);
    if (error) {
      console.error("[auth] confirmation resend failed", error);
      toast.error(authErrorMessage(error.message));
      return;
    }
    toast.success("Solicitação enviada. Verifique sua caixa de entrada e também o spam / lixo eletrônico.");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setCanResend(false);
    const normalizedEmail = email.trim();
    if (mode === "up" && fullName.trim().length < 2) { setBusy(false); toast.error("Informe seu nome."); return; }
    const res =
      mode === "up"
        ? await supabase.auth.signUp({ email: normalizedEmail, password, options: { emailRedirectTo: window.location.origin + "/auth", data: { full_name: fullName.trim(), name: fullName.trim(), referral_id: sessionStorage.getItem("chq-referral") || null } } })
        : await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
    setBusy(false);
    if (res.error) {
      const unconfirmed = res.error.message.toLowerCase().includes("email not confirmed");
      if (unconfirmed) setCanResend(true);
      console.error("[auth] email authentication failed", res.error);
      toast.error(unconfirmed ? "Seu e-mail ainda não foi confirmado. Use o botão para reenviar o link." : authErrorMessage(res.error.message));
      return;
    }
    if (mode === "up" && res.data.user?.identities?.length === 0) {
      setCanResend(true);
      toast.error("Esse e-mail já tem conta. Entre ou reenvie a confirmação.");
      return;
    }
    if (mode === "up" && !res.data.session) {
      setCanResend(true);
      toast.success("Enviamos um link de confirmação para seu e-mail. Veja também a caixa de spam / lixo eletrônico.");
    }
  }

  async function google() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + "/auth" },
    });
    if (error) {
      console.error("[auth] Google OAuth unavailable", error);
      const message = error.message.toLowerCase();
      if (message.includes("missing oauth secret") || message.includes("provider is not enabled")) {
        toast.error("Login com Google indisponível no momento. Use e-mail e senha.");
      } else {
        toast.error("Não foi possível iniciar o login com Google. Tente novamente mais tarde.");
      }
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4 py-8 text-slate-900">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-slate-900 shadow-lg">
        <Link to="/" className="mb-6 flex flex-col items-center gap-2 text-slate-900">
          <Logo size={48} />
          <span className="font-display text-3xl font-semibold text-slate-900">Chequetto</span>
        </Link>
        {currentSessionEmail ? (
          <div className="space-y-4 text-center">
            <p className="rounded-lg bg-teal-50 px-4 py-3 text-sm text-teal-900">
              Você já está conectado como <strong>{currentSessionEmail}</strong>
            </p>
            <Button type="button" className="w-full bg-teal-700 text-white hover:bg-teal-800" onClick={() => navigate({ to: "/", replace: true })}>
              Continuar para o Chat
            </Button>
            <Button type="button" variant="outline" className="w-full" onClick={async () => {
              setBusy(true);
              const { error } = await supabase.auth.signOut();
              setBusy(false);
              if (error) {
                toast.error("Não foi possível sair da conta. Tente novamente.");
                return;
              }
              setCurrentSessionEmail(null);
              setEmail("");
              setPassword("");
            }} disabled={busy}>
              Sair da conta
            </Button>
          </div>
        ) : (
          <>
            <Button variant="outline" className="w-full border-slate-300 bg-white text-slate-800 hover:bg-slate-50 hover:text-slate-900" onClick={google}>{t("google")}</Button>
            <div className="my-5 h-px bg-slate-200" />
            <form onSubmit={submit} className="space-y-4">
          {mode === "up" && <div className="space-y-1.5">
            <Label htmlFor="full-name" className="text-slate-700">Seu nome</Label>
            <Input id="full-name" type="text" autoComplete="name" required minLength={2} maxLength={120} value={fullName} onChange={(e) => setFullName(e.target.value)} className="border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus-visible:ring-teal-700" />
          </div>}
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-slate-700">{t("email")}</Label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus-visible:ring-teal-700" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pw" className="text-slate-700">{t("password")}</Label>
            <Input id="pw" type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus-visible:ring-teal-700" />
          </div>
          <Button type="submit" className="w-full bg-teal-700 text-white hover:bg-teal-800" disabled={busy}>{mode === "up" ? t("signUp") : t("signIn")}</Button>
        </form>
        {canResend && (
          <Button variant="outline" className="mt-3 w-full whitespace-normal text-center" onClick={resendConfirmation} disabled={busy}>
            Reenviar e-mail de confirmação
          </Button>
        )}
            <Button variant="link" className="mt-4 w-full whitespace-normal text-center text-sm text-muted-foreground hover:text-gold" onClick={() => { setMode(mode === "up" ? "in" : "up"); setCanResend(false); }}>
              {mode === "up" ? t("haveAccount") : t("noAccount")}
            </Button>
          </>
        )}
      </div>
    </main>
  );
}
