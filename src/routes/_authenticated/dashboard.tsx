import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowUpRight, CalendarClock, MessageSquare, Trash2 } from "lucide-react";
import { getMe, getHistory, clearHistory } from "@/lib/app.functions";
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
  const clearHistoryFn = useServerFn(clearHistory);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    if (me.data && !me.data.profile?.onboarded) navigate({ to: "/onboarding" });
  }, [me.data, navigate]);

  const handleClearHistory = async () => {
    if (!window.confirm("Tem certeza de que deseja limpar todo o seu histórico de conversas? Esta ação não pode ser desfeita.")) return;
    setClearing(true);
    try {
      await clearHistoryFn();
      await history.refetch();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Não foi possível limpar o histórico.");
    } finally {
      setClearing(false);
    }
  };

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
    <main className="relative min-h-[calc(100vh-5rem)] overflow-hidden bg-[#080d14] px-5 py-10 text-white sm:px-8 lg:px-12">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 right-[-8rem] h-[26rem] w-[26rem] rounded-full bg-[#D4AF37]/[0.07] blur-[110px]" />
      <div className="relative mx-auto w-full max-w-5xl">
        <header className="mb-9 grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="mb-3 inline-flex rounded-full border border-[#D4AF37]/25 bg-[#D4AF37]/[0.08] px-3 py-1 text-[10px] font-semibold tracking-[0.24em] text-[#D4AF37]">CHEQUETTO AI</p>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Histórico de Conversas</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">Suas conversas são privadas e ficam disponíveis por até 30 dias.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={clearing || messages.length === 0}
            onClick={handleClearHistory}
            className="w-full border-white/15 bg-white/[0.03] text-slate-200 hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-200 md:w-auto"
          >
            <Trash2 size={16} className="mr-2" />
            {clearing ? "Limpando..." : "Limpar histórico"}
          </Button>
        </header>

        {history.isLoading ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-sm text-slate-400">Carregando conversas…</div>
        ) : history.isError ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-sm text-slate-300">
            Não foi possível carregar as conversas.
            <Button variant="outline" className="ml-3" onClick={() => void history.refetch()}>Tentar novamente</Button>
          </div>
        ) : messages.length > 0 ? (
          <section className="space-y-3" aria-label="Conversas anteriores">
            {messages.map(message => (
              <article key={message.id} className="group flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition-colors hover:border-[#D4AF37]/40 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="whitespace-pre-wrap break-words text-base font-medium leading-relaxed text-white">{message.content}</p>
                  <p className="mt-3 flex items-center gap-2 text-xs text-slate-300">
                    <CalendarClock size={14} className="text-[#D4AF37]" />
                    {new Date(message.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                  </p>
                </div>
                <Button asChild className="shrink-0 bg-[#D4AF37] text-[#17130a] hover:bg-[#e4c45b]">
                  <Link to="/chat">Continuar conversa <ArrowUpRight size={16} className="ml-2" /></Link>
                </Button>
              </article>
            ))}
          </section>
        ) : (
          <section className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-12 text-center">
            <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/20 bg-[#D4AF37]/[0.07] text-[#D4AF37]">
              <MessageSquare size={23} strokeWidth={1.5} />
            </span>
            <h2 className="text-lg font-semibold text-white">Seu próximo assunto começa aqui.</h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-300">Quando você conversar com o Chequetto, suas mensagens aparecerão neste espaço.</p>
            <Button asChild className="mt-6 bg-[#D4AF37] text-[#17130a] hover:bg-[#e4c45b]">
              <Link to="/">Iniciar nova conversa <ArrowUpRight size={16} className="ml-2" /></Link>
            </Button>
          </section>
        )}
      </div>
    </main>
  );
}
