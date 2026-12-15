import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { ArrowUpRight, Clock3, MessageSquare } from "lucide-react";
import { getMe, getHistory } from "@/lib/app.functions";
import { Button } from "@/components/ui/button";

type HistoryMessage = { id: string; role: string; content: string; created_at: string };

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: "Histórico de Conversas — Chequetto AI" },
    { name: "description", content: "Acesse e retome suas conversas anteriores." },
    { property: "og:title", content: "Histórico de Conversas — Chequetto AI" },
    { property: "og:description", content: "Acesse e retome suas conversas anteriores." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Dashboard,
});

function Dashboard() {
  const navigate = useNavigate();
  const me = useQuery({ queryKey: ["me"], queryFn: useServerFn(getMe) });
  const history = useQuery({ queryKey: ["history"], queryFn: useServerFn(getHistory) });

  useEffect(() => {
    if (me.data && !me.data.profile?.onboarded) navigate({ to: "/onboarding" });
  }, [me.data, navigate]);

  if (me.isError) return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-4 bg-[#080d14] px-5 text-white">
      <p className="text-sm text-slate-300">Não foi possível carregar seu histórico.</p>
      <Button onClick={() => { void me.refetch(); void history.refetch(); }}>Tentar novamente</Button>
    </main>
  );

  if (me.isLoading || !me.data?.profile?.onboarded) return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#080d14] text-sm text-slate-400">
      <span className="animate-pulse">Carregando histórico…</span>
    </main>
  );

  const messages = ((history.data ?? []) as HistoryMessage[])
    .filter(message => message.role === "user" && message.content?.trim())
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-[#080d14] px-5 py-10 text-white sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-9">
          <p className="mb-3 text-[11px] font-semibold tracking-[0.24em] text-amber-400">CHEQUETTO AI</p>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Histórico de Conversas</h1>
          <p className="mt-3 text-sm text-slate-300">Acesse e retome suas conversas anteriores.</p>
        </header>

        {history.isLoading ? (
          <div className="rounded-2xl border border-white/10 bg-[#0b1118] p-8 text-sm text-slate-400">Carregando conversas…</div>
        ) : messages.length > 0 ? (
          <section className="space-y-3" aria-label="Conversas anteriores">
            {messages.map(message => (
              <article key={message.id} className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0b1118] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="whitespace-pre-wrap break-words text-base font-medium leading-relaxed text-white">{message.content}</p>
                  <p className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                    <Clock3 size={14} />
                    {new Date(message.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                  </p>
                </div>
                <Button asChild className="shrink-0 bg-amber-400 text-slate-950 hover:bg-amber-300">
                  <Link to="/chat">Abrir conversa <ArrowUpRight size={16} /></Link>
                </Button>
              </article>
            ))}
          </section>
        ) : (
          <section className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0b1118] px-6 py-12 text-center">
            <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-400">
              <MessageSquare size={23} strokeWidth={1.5} />
            </span>
            <h2 className="text-lg font-semibold text-white">Nenhuma conversa encontrada</h2>
            <Button asChild className="mt-6 bg-amber-400 text-slate-950 hover:bg-amber-300">
              <Link to="/">Iniciar nova conversa <ArrowUpRight size={16} /></Link>
            </Button>
          </section>
        )}
      </div>
    </main>
  );
}
