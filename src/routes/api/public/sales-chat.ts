import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

/**
 * Chat do Cérebro Vendedor (Sandro, programador oficial da Chequetto IA).
 * Independente de /api/public/guest-chat: tem instrução de sistema própria (src/lib/sales-brain.ts),
 * não usa CHEQUETTO_IDENTITY e não grava nada. Usa o mesmo pool de provedores de IA já existente.
 */
const MAX_MESSAGES = 60;
const MAX_CHARS = 2000;
const WHATSAPP = "https://wa.me/5528999038527";

const Body = z.object({
  messages: z
    .array(
      z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(MAX_CHARS) }),
    )
    .min(1)
    .max(MAX_MESSAGES),
});

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

// Proteção simples contra abuso do endpoint público (não identifica nem cadastra ninguém).
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 30;
const hits = new Map<string, { n: number; reset: number }>();

function tooMany(request: Request): boolean {
  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "anon";
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const cur = hits.get(ip);
  if (!cur || cur.reset < now) {
    hits.set(ip, { n: 1, reset: now + WINDOW_MS });
    return false;
  }
  cur.n += 1;
  return cur.n > MAX_PER_WINDOW;
}

export const Route = createFileRoute("/api/public/sales-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success)
          return json(400, {
            error: "invalid",
            message: "Não entendi sua mensagem. Tente de novo.",
          });
        const { messages } = parsed.data;
        if (messages[messages.length - 1]?.role !== "user")
          return json(400, { error: "invalid", message: "Envie uma mensagem para continuar." });
        if (tooMany(request))
          return json(429, {
            error: "rate_limited",
            message: "Muitas mensagens em pouco tempo. Aguarde um instante e continue.",
          });

        const { buildSalesSystemPrompt, splitSalesHistory } = await import("@/lib/sales-brain");
        const { recent, older } = splitSalesHistory(messages);
        const system = buildSalesSystemPrompt({ older });

        const { poolComplete } = await import("@/lib/provider-pool.server");
        const r = await poolComplete([{ role: "system", content: system }, ...recent], 450);
        if (r) return json(200, { text: r.text });

        // Sem chaves no pool (ex.: prévia do Lovable) → IA embutida, como no guest-chat.
        try {
          const { completeText } = await import("@/lib/ai.server");
          const transcript = recent.map((m) => `${m.role}: ${m.content}`).join("\n");
          const text = await completeText({ kind: "lovable" }, system, transcript);
          return json(200, { text });
        } catch (e) {
          console.error(
            "sales-chat: nenhuma IA respondeu",
            e instanceof Error ? e.message : "error",
          );
          const { providerReport } = await import("@/lib/provider-pool.server");
          console.error(
            "sales-chat: provedores",
            providerReport()
              .map((p) => `${p.provider}:${p.keys}:${p.ultimo_erro ? p.ultimo_erro.status : "ok"}`)
              .join(" "),
          );
          return json(503, {
            error: "unavailable",
            message: `Estou com uma instabilidade rápida. Fale direto com o Sandro no WhatsApp: ${WHATSAPP}`,
          });
        }
      },
    },
  },
});

