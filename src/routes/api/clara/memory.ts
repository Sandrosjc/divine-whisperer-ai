import { createFileRoute } from "@tanstack/react-router";
import { authUser } from "@/server/supabase-rest";

const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };

/** Botão "apagar meu histórico de estudos": remove ficha, exercícios, caderno de erros e redações do próprio aluno. */
export const Route = createFileRoute("/api/clara/memory")({
  server: {
    handlers: {
      DELETE: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace("Bearer ", "");
        if (!token)
          return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers });
        const u = await authUser(token);
        if (!u)
          return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers });
        const { deleteMyStudyData } = await import("@/lib/clara/memory.server");
        try {
          await deleteMyStudyData(token);
          return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
        } catch (e) {
          console.error("[clara-memory-delete]", e instanceof Error ? e.message : e);
          return new Response(JSON.stringify({ error: "unavailable" }), { status: 503, headers });
        }
      },
    },
  },
});
