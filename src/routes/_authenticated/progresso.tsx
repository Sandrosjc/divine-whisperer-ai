import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ClaraProgressView, type ProgressData } from "@/components/ClaraProgress";

export const Route = createFileRoute("/_authenticated/progresso")({
  head: () => ({
    meta: [
      { title: "Meu progresso — Professora Clara" },
      {
        name: "description",
        content: "Acompanhe seus acertos, seu caderno de erros e a evolução da sua redação.",
      },
    ],
  }),
  component: ProgressPage,
});

type State = { kind: "loading" } | { kind: "ready"; data: ProgressData } | { kind: "unavailable" };

function ProgressPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data: s } = await supabase.auth.getSession();
      const token = s.session?.access_token;
      if (!token) return setState({ kind: "unavailable" });
      const res = await fetch("/api/clara/progress", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return setState({ kind: "unavailable" });
      setState({ kind: "ready", data: (await res.json()) as ProgressData });
    } catch {
      setState({ kind: "unavailable" });
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function remove() {
    setDeleting(true);
    try {
      const { data: s } = await supabase.auth.getSession();
      const token = s.session?.access_token;
      if (token)
        await fetch("/api/clara/memory", {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
    } finally {
      setDeleting(false);
      await load();
    }
  }

  // A mensagem pronta vai para o campo do chat da tela principal; a pessoa só toca em enviar.
  function review() {
    try {
      sessionStorage.setItem("chq-prefill", "Quero revisar meus erros de hoje.");
    } catch {
      /* sem armazenamento */
    }
    void navigate({ to: "/" });
  }

  return (
    <main>
      <div className="mx-auto max-w-3xl px-4 pt-4">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft size={16} /> Voltar para a Clara
        </Link>
      </div>
      {state.kind === "loading" && (
        <p className="p-4 text-center text-sm text-muted-foreground">Carregando seu progresso…</p>
      )}
      {state.kind === "unavailable" && (
        <p className="p-4 text-center text-sm">
          Seu progresso vai aparecer em instantes. Tente de novo em um minuto.
        </p>
      )}
      {state.kind === "ready" && (
        <ClaraProgressView
          data={state.data}
          onReview={review}
          onDelete={() => void remove()}
          deleting={deleting}
        />
      )}
    </main>
  );
}
