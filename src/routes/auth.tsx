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
  validateSearch: (search: Record<string, unknown>): { mode?: "in"; next?: "recipes" } => ({ ...(search["mode"] === "in" ? { mode: "in" as const } : {}), ...(search["next"] === "recipes" ? { next: "recipes" as const } : {}) }),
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

function AuthPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [mode, setMode] = useState<"in" | "up">(search.mode ?? "up");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setMode(search.mode ?? "up"); }, [search.mode]);

  const redirecting = useRef(false);
  useEffect(() => {
    // Preserva o identificador de indicação vindo de um link compartilhado.
    const params = new URLSearchParams(window.location.search);
    const referral = params.get("ref");
    if (referral && /^[0-9a-f-]{36}$/i.test(referral)) sessionStorage.setItem("chq-referral", referral);
    if (params.get("next") === "recipes") sessionStorage.setItem("chq-next", "recipes");

    async function continueAfterAuth(sessionFromEvent?: Session | null) {
      if (redirecting.current) return;
      const session = sessionFromEvent ?? (await supabase.auth.getSession()).data.session;
      if (!session) return;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("onboarded,full_name")
        .eq("id", session.user.id)
        .maybeSingle();

      if (profileError) {
        console.error("[auth] could not verify profile after authentication", profileError.message);
        toast.error("Não foi possível carregar seu perfil. Tente novamente.");
        return;
      }

      redirecting.current = true;
      if (profile?.onboarded === true && !!profile.full_name?.trim()) {
        const next = sessionStorage.getItem("chq-next");
        if (next === "recipes") {
          sessionStorage.removeItem("chq-next");
          navigate({ to: "/receitas", replace: true });
        } else {
          navigate({ to: "/chat", replace: true });
        }
      } else {
        navigate({ to: "/onboarding", replace: true });
      }
    }

    void continueAfterAuth();
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) void continueAfterAuth(session);
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res =
      mode === "up"
        ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + "/auth" + window.location.search, data: { referral_id: sessionStorage.getItem("chq-referral") || null } } })
        : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (res.error) {
      toast.error(res.error.message);
      return;
    }
    if (mode === "up" && !res.data.session) toast.success(t("checkEmail"));
  }

  async function google() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + window.location.pathname + window.location.search },
    });
    if (error) toast.error(error.message);
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-glow">
        <Link to="/" className="mb-6 flex flex-col items-center gap-2">
          <Logo size={48} />
          <span className="font-display text-3xl font-semibold">Chequetto</span>
        </Link>
        <Button variant="outline" className="w-full" onClick={google}>{t("google")}</Button>
        <div className="my-5 h-px bg-border" />
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">{t("email")}</Label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pw">{t("password")}</Label>
            <Input id="pw" type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>{mode === "up" ? t("signUp") : t("signIn")}</Button>
        </form>
        <Button variant="link" className="mt-4 w-full whitespace-normal text-center text-sm text-muted-foreground hover:text-gold" onClick={() => setMode(mode === "up" ? "in" : "up")}>
          {mode === "up" ? t("haveAccount") : t("noAccount")}
        </Button>
      </div>
    </main>
  );
}
