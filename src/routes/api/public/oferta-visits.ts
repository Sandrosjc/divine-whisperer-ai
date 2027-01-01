import { createFileRoute } from "@tanstack/react-router";
import { rpc } from "@/server/supabase-rest";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export const Route = createFileRoute("/api/public/oferta-visits")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        try {
          const body = (await request.json()) as { visitorHash?: unknown };
          const hash = typeof body.visitorHash === "string" ? body.visitorHash : "";
          if (!/^[a-f0-9]{64}$/.test(hash)) return json({ ok: false }, 400);
          await rpc("track_oferta_page_visit", { p_visitor_hash: hash });
          return json({ ok: true });
        } catch {
          return json({ ok: false }, 500);
        }
      },
      GET: async () => {
        try {
          const total = await rpc<number>("get_oferta_page_visits");
          return json({ total: Number(total) || 0 });
        } catch {
          return json({ total: 0 }, 503);
        }
      },
    },
  },
});
