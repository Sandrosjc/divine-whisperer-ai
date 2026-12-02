import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authUser } from "@/server/supabase-rest";
import { PLAN_CATALOG, getAsaasCycle, getBillingPrice, type BillingPeriod } from "@/lib/plan-catalog";

const Body = z.object({ plan: z.enum(["social", "student", "culinary", "family", "smart_home", "professionals", "business"]), billingPeriod: z.enum(["monthly", "quarterly", "annual"]) });
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});

function nextDueDate() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export const Route = createFileRoute("/api/billing/checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
        if (!token) return json(401, { error: "unauthorized" });
        const user = await authUser(token);
        if (!user || user.is_anonymous) return json(401, { error: "registered_account_required" });
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json(400, { error: "invalid_plan" });

        const plan = PLAN_CATALOG.find((p) => p.dbPlan === parsed.data.plan);
        if (!plan || plan.price <= 0) return json(400, { error: "invalid_plan" });
        const billingPeriod = parsed.data.billingPeriod as BillingPeriod;
        const amount = getBillingPrice(plan, billingPeriod);
        const asaasCycle = getAsaasCycle(billingPeriod);

        const apiKey = process.env["ASAAS_API_KEY"];
        const webhookToken = process.env["ASAAS_WEBHOOK_TOKEN"];
        const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
        const environment = (process.env["ASAAS_ENV"] ?? "sandbox").toLowerCase();
        if (!apiKey || !webhookToken || !serviceRoleKey || !process.env["SUPABASE_URL"]) {
          return json(503, { error: "payment_not_configured" });
        }
        if (environment !== "sandbox" && environment !== "production") return json(500, { error: "invalid_asaas_environment" });

        const appUrl = (process.env["APP_URL"] ?? "https://www.chequetto.online").replace(/\/$/, "");
        const apiBase = environment === "production" ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3";
        const checkoutHost = environment === "production" ? "https://asaas.com" : "https://sandbox.asaas.com";
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const admin = supabaseAdmin as any;

        const { data: profile, error: profileError } = await admin
          .from("profiles")
          .select("id,email,full_name,age,onboarded")
          .eq("id", user.id)
          .maybeSingle();
        if (profileError || !profile?.onboarded || !profile.full_name?.trim() || profile.age == null) {
          return json(409, { error: "onboarding_required" });
        }

        const { data: order, error: orderError } = await admin
          .from("billing_orders")
          .insert({ user_id: user.id, plan: plan.dbPlan, amount, billing_cycle: asaasCycle, external_reference: crypto.randomUUID(), status: "pending" })
          .select("id,external_reference")
          .single();
        if (orderError || !order) {
          console.error("[billing] could not create order", orderError?.message);
          return json(500, { error: "could_not_create_order" });
        }

        const payload = {
          billingTypes: ["CREDIT_CARD"],
          chargeTypes: ["RECURRENT"],
          minutesToExpire: 60,
          externalReference: order.external_reference,
          callback: {
            successUrl: `${appUrl}/plans?payment=processing`,
            cancelUrl: `${appUrl}/plans?payment=canceled`,
            expiredUrl: `${appUrl}/plans?payment=expired`,
          },
          items: [{ name: `Plano Chequetto ${plan.name}`, description: `Assinatura Chequetto ${billingPeriod === "monthly" ? "mensal" : billingPeriod === "quarterly" ? "trimestral" : "anual"}`, quantity: 1, value: amount }],
          subscription: { cycle: asaasCycle, nextDueDate: nextDueDate() },
          ...(profile.email ? { customerData: { name: profile.full_name, email: profile.email } } : {}),
        };

        try {
          const response = await fetch(`${apiBase}/checkouts`, {
            method: "POST",
            headers: { "Content-Type": "application/json", accept: "application/json", access_token: apiKey },
            body: JSON.stringify(payload),
          });
          const result = await response.json().catch(() => ({})) as { id?: string; errors?: { description?: string }[] };
          if (!response.ok || !result.id) {
            await admin.from("billing_orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", order.id);
            console.error("[billing] Asaas checkout failed", response.status, result.errors?.[0]?.description ?? "unknown error");
            return json(502, { error: "asaas_checkout_failed", detail: result.errors?.[0]?.description ?? "Asaas did not create the checkout." });
          }
          const checkoutUrl = `${checkoutHost}/checkoutSession/show?id=${encodeURIComponent(result.id)}`;
          const { error: updateError } = await admin.from("billing_orders").update({ asaas_checkout_id: result.id, checkout_url: checkoutUrl, updated_at: new Date().toISOString() }).eq("id", order.id);
          if (updateError) {
            console.error("[billing] checkout created but could not be saved", updateError.message);
            return json(500, { error: "checkout_persistence_failed" });
          }
          return json(200, { checkoutUrl });
        } catch (error) {
          await admin.from("billing_orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", order.id);
          console.error("[billing] Asaas request failed", error instanceof Error ? error.message : "unknown");
          return json(502, { error: "asaas_unavailable" });
        }
      },
    },
  },
});
