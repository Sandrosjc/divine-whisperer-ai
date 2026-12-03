import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import type { ModelMessage } from "ai";
import { authUser, rpc, selectRows } from "@/server/supabase-rest";

const Body = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().min(1).max(8000),
  })).min(1).max(20),
  language: z.string().trim().min(2).max(20).default("pt-BR"),
}).refine((value) => value.messages[value.messages.length - 1]?.role === "user", {
  message: "A última mensagem precisa ser do administrador.",
});

type AdminProfile = {
  full_name?: string | null;
  birth_date?: string | null;
  city?: string | null;
  memory_summary?: string | null;
};

function json(status: number, error: string) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export const Route = createFileRoute("/api/admin-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
        if (!token) return json(401, "Sessão não encontrada. Entre novamente.");

        const user = await authUser(token);
        if (!user || user.is_anonymous) return json(401, "Sessão inválida. Entre novamente.");

        let isAdmin = false;
        try {
          isAdmin = await rpc<boolean>("has_role", { _user_id: user.id, _role: "admin" }, token);
        } catch (error) {
          console.error("Falha ao validar função administrativa no Chat ADM:", error);
          return json(403, "Acesso administrativo não autorizado.");
        }
        if (!isAdmin) return json(403, "Acesso administrativo não autorizado.");

        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json(400, "Mensagem inválida.");

        try {
          const ai = await import("@/lib/ai.server");
          const profiles = await selectRows<AdminProfile[]>(
            `profiles?id=eq.${encodeURIComponent(user.id)}&select=full_name,birth_date,city,memory_summary`,
            token,
          ).catch(() => []);
          const profile = profiles[0] ?? {};

          // Usa o motor compartilhado, sem executar a RPC de consumo de mensagens.
          // Não verifica assinatura/plano e não grava mensagens no histórico dos clientes.
          const engine = await ai.resolveEngine(user.id, "free");
          const instructions = [
            ai.persona(profile, parsed.data.language),
            "Você está no Chat ADM do Chequetto. O interlocutor é um administrador autorizado. Responda normalmente, com profundidade e objetividade. Este chat administrativo não consome créditos, não aplica limite diário e não depende de assinatura. Não grave nem solicite gravação de conversas neste fluxo.",
          ].join("\n\n");
          const messages = parsed.data.messages as ModelMessage[];
          return await ai.streamAnswer(engine, instructions, messages, async () => {
            // Intencionalmente sem persistência: o histórico existe apenas nesta sessão do navegador.
          });
        } catch (error) {
          const ai = await import("@/lib/ai.server");
          if (error instanceof ai.EngineError) return json(error.status, error.message);
          console.error("Erro no Chat ADM:", error);
          return json(500, "A Chequetto não conseguiu responder agora. Tente novamente.");
        }
      },
    },
  },
});
