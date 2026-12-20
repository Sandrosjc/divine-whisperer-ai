import { createFileRoute } from "@tanstack/react-router";
import { authUser } from "@/server/supabase-rest";

const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };

/** Painel "Meu progresso": só devolve dados do aluno dono do login. */
export const Route = createFileRoute("/api/clara/progress")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace("Bearer ", "");
        if (!token)
          return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers });
        const u = await authUser(token);
        if (!u)
          return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers });
        const { loadProgress } = await import("@/lib/clara/memory.server");
        const { loadUsageSummary } = await import("@/lib/clara/budget.server");
        try {
          const [progress, usage] = await Promise.all([
            loadProgress(u.id, token),
            loadUsageSummary(u.id, token),
          ]);
          return new Response(JSON.stringify({ ...progress, usage }), { status: 200, headers });
        } catch (e) {
          console.error("[clara-progress]", e instanceof Error ? e.message : e);
          return new Response(JSON.stringify({ error: "unavailable" }), { status: 503, headers });
        }
      },
    },
  },
});
