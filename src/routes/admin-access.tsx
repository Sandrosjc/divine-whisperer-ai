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
        const body = await response.json().catch(() => ({}));
        setError(body.error === "not_configured"
          ? "A senha administrativa ainda não está configurada no Render (ADMIN_PASSWORD)."
          : "E-mail ou senha incorretos. Confira e tente novamente.");
        return;
      }
      navigate({ to: "/admin", replace: true });
    } catch {
      setError("Não foi possível validar a senha. Tente novamente.");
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
      <div className="space-y-2"><Label htmlFor="admin-password">Senha</Label><Input id="admin-password" type="password" autoComplete="current-password" minLength={12} maxLength={256} required value={password} onChange={e => setPassword(e.target.value)} /></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy || !email.trim() || password.length < 12}>{busy ? "Verificando…" : "Entrar no painel"}</Button>
    </form>
    <Button asChild variant="ghost" className="mt-6 justify-start px-0"><Link to="/"><ArrowLeft size={16} />Voltar ao site</Link></Button>
  </main>;
}
