import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { LockKeyhole, ArrowLeft } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/admin-access")({
  head: () => ({ meta: [
    { title: "Acesso administrativo — Chequetto" },
    { name: "description", content: "Acesso restrito ao painel administrativo do Chequetto." },
    { name: "robots", content: "noindex, nofollow" },
  ] }), component: AdminAccess,
});
function AdminAccess() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("sjc369sjc@gmail.com");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({})) as { error?: string };
        if (body.error === "not_configured") {
          setError("A senha administrativa não está configurada corretamente no serviço do Render (ADMIN_PASSWORD).");
        } else if (body.error === "too_many_attempts" || response.status === 429) {
          const retryAfter = Number(response.headers.get("Retry-After"));
          const waitMinutes = Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.ceil(retryAfter / 60)
            : 15;
          setError(`Muitas tentativas de acesso. Aguarde aproximadamente ${waitMinutes} minuto(s) antes de tentar novamente.`);
        } else if (body.error === "forbidden" || response.status === 403) {
          setError("A solicitação de acesso foi bloqueada pelo servidor. Atualize a página e tente novamente.");
        } else if (response.status === 401 || body.error === "invalid_password") {
          setError("E-mail ou senha não conferem com as credenciais administrativas configuradas.");
        } else {
          setError(`O servidor não conseguiu validar o acesso (erro HTTP ${response.status}). Tente novamente mais tarde.`);
        }
        return;
      }
      await navigate({ to: "/admin", replace: true });
    } catch {
      setError("Não foi possível comunicar com o servidor. Verifique sua conexão e tente novamente.");
    } finally {
      setBusy(false);
      setPassword("");
    }
  }
  return <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-12">
    <Logo size={46} />
    <div className="mt-8 flex items-center gap-2 text-gold"><LockKeyhole size={18} /><span className="text-xs">Chequetto · Administração</span></div>
    <h1 className="mt-4 text-4xl">Acesso administrativo</h1>
    <p className="mt-4 text-sm leading-6 text-muted-foreground">Entre com o e-mail administrativo autorizado e a senha privada configurada no Render.</p>
    <form onSubmit={verify} className="mt-8 space-y-5">
      <div className="space-y-2"><Label htmlFor="admin-email">E-mail</Label><Input id="admin-email" type="email" autoComplete="username" maxLength={255} required value={email} onChange={e => setEmail(e.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="admin-password">Senha</Label><Input id="admin-password" type="password" autoComplete="current-password" minLength={6} maxLength={256} required value={password} onChange={e => setPassword(e.target.value)} /></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy || !email.trim() || password.length < 6}>{busy ? "Verificando…" : "Entrar no painel"}</Button>
    </form>
    <Button asChild variant="ghost" className="mt-6 justify-start px-0"><Link to="/"><ArrowLeft size={16} />Voltar ao site</Link></Button>
  </main>;
}
