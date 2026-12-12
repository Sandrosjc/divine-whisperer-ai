import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/billing/recipes-status")({
  server: {
    handlers: {
      GET: async () => {
        const enabled = Boolean(process.env["ASAAS_SANDBOX_API_KEY"] && process.env["ASAAS_SANDBOX_WEBHOOK_TOKEN"]);
        return new Response(JSON.stringify({ enabled, environment: "sandbox" }), {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      },
    },
  },
});
