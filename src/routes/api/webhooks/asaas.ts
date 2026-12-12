import { createFileRoute } from "@tanstack/react-router";

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});

function safeEqual(a: string, b: string): boolean {
  const aa = new TextEncoder().encode(a);
  const bb = new TextEncoder().encode(b);
  if (aa.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < aa.length; i++) diff |= (aa[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}

export const Route = createFileRoute("/api/webhooks/asaas")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secrets = [process.env["ASAAS_WEBHOOK_TOKEN"], process.env["ASAAS_SANDBOX_WEBHOOK_TOKEN"]].filter((value): value is string => !!value);
        if (!process.env["SUPABASE_SERVICE_ROLE_KEY"] || !process.env["SUPABASE_URL"]) {
          return json(503, { error: "webhook_storage_not_configured" });
        }
        const received = request.headers.get("asaas-access-token") ?? "";
        if (!received || !secrets.some((secret) => safeEqual(secret, received))) return json(401, { error: "unauthorized" });

        const payload = await request.json().catch(() => null) as Record<string, any> | null;
        const eventId = typeof payload?.["id"] === "string" ? payload["id"] : "";
        const eventType = typeof payload?.["event"] === "string" ? payload["event"] : "";
        if (!eventId || !eventType || !payload) return json(400, { error: "invalid_event" });

        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const admin = supabaseAdmin as any;
          const { error } = await admin.rpc("process_asaas_webhook", {
            _event_id: eventId,
            _event_type: eventType,
            _payload: payload,
          });
          if (error) {
            console.error("[asaas-webhook] processing failed", eventType, error.message);
            return json(503, { error: "processing_failed" });
          }
          return json(200, { received: true });
        } catch (error) {
          console.error("[asaas-webhook] unavailable", error instanceof Error ? error.message : "unknown");
          return json(503, { error: "temporarily_unavailable" });
        }
      },
    },
  },
});
