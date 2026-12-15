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
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-4 bg-[#f5fbfb] px-5 text-[#23454b]">
      <p className="text-sm text-slate-200">Não foi possível carregar seu histórico.</p>
      <Button onClick={() => { void me.refetch(); void history.refetch(); }}>Tentar novamente</Button>
    </main>
  );

  if (me.isLoading || !me.data?.profile?.onboarded) return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#f5fbfb] text-sm text-[#526a6d]">
      <span className="animate-pulse">Carregando histórico…</span>
    </main>
  );

  const messages = ((history.data ?? []) as HistoryMessage[])
    .filter(message => message.role === "user" && message.content?.trim())
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-[#f5fbfb] px-5 py-8 text-[#23454b] sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-9 grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="mb-3 inline-flex rounded-full border border-[#c5e2df] bg-[#e7f4f3] px-3 py-1 text-[10px] font-semibold tracking-[0.18em] text-[#167e7b]">CHEQUETTO AI</p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#173a43] sm:text-4xl">Histórico de Conversas</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#526a6d]">Suas conversas são privadas e ficam disponíveis por até 30 dias.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={clearing || messages.length === 0}
            onClick={handleClearHistory}
            className="w-full border-[#c5e2df] bg-white text-[#23454b] hover:border-red-300 hover:bg-red-50 hover:text-red-700 md:w-auto"
          >
            <Trash2 size={16} className="mr-2" />
            {clearing ? "Limpando..." : "Limpar histórico"}
          </Button>
        </header>

        {history.isLoading ? (
          <div className="rounded-2xl border border-[#c5e2df] bg-white p-6 text-sm text-[#526a6d] shadow-sm">Carregando conversas…</div>
        ) : history.isError ? (
          <div className="rounded-2xl border border-[#c5e2df] bg-white p-6 text-sm text-[#23454b] shadow-sm">
            Não foi possível carregar as conversas.
            <Button variant="outline" className="ml-3" onClick={() => void history.refetch()}>Tentar novamente</Button>
          </div>
        ) : messages.length > 0 ? (
          <section className="space-y-3" aria-label="Conversas anteriores">
            {messages.map(message => {
              const title = message.content.trim().replace(/\\s+/g, " ").slice(0, 84);
              return (
              <article key={message.id} className="group flex flex-col gap-4 rounded-xl border border-[#c5e2df] bg-white p-5 shadow-sm transition-colors hover:border-[#167e7b]/50 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#167e7b]">Assunto da conversa</p>
                  <h2 className="break-words text-base font-semibold leading-snug text-[#173a43]">{title}{message.content.trim().length > 84 ? "…" : ""}</h2>
                  <p className="mt-3 flex items-center gap-2 text-xs text-[#526a6d]">
                    <CalendarClock size={14} className="text-[#167e7b]" />
                    {new Date(message.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                  </p>
                </div>
                <Button asChild className="shrink-0 bg-[#167e7b] text-white hover:bg-[#116d6b]">
                  <Link to="/chat">Continuar conversa <ArrowUpRight size={16} className="ml-2" /></Link>
                </Button>
              </article>
              );
            })}
          </section>
        ) : (
          <section className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-[#c5e2df] bg-white px-6 py-12 text-center shadow-sm">
            <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#c5e2df] bg-[#e7f4f3] text-[#167e7b]">
              <MessageSquare size={23} strokeWidth={1.5} />
            </span>
            <h2 className="text-lg font-semibold text-[#173a43]">Seu próximo assunto começa aqui.</h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#526a6d]">Quando você conversar com o Chequetto, suas mensagens aparecerão neste espaço.</p>
            <Button asChild className="mt-6 bg-[#167e7b] text-white hover:bg-[#116d6b]">
              <Link to="/">Iniciar nova conversa <ArrowUpRight size={16} className="ml-2" /></Link>
            </Button>
          </section>
        )}
      </div>
    </main>
  );
}
