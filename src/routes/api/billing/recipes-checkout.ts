import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authUser } from "@/server/supabase-rest";

const Body = z.object({
  billingPeriod: z.enum(["monthly", "quarterly", "annual"]),
  cpfCnpj: z.string().min(1),
  fullName: z.string().min(1),
});
const prices = { monthly: 29.9, quarterly: 69.9, annual: 228 } as const;
const cycles = { monthly: "MONTHLY", quarterly: "QUARTERLY", annual: "YEARLY" } as const;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const digits = (value: string) => value.replace(/\D/g, "");
const nextDueDate = () => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

export const Route = createFileRoute("/api/billing/recipes-checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
        if (!token) return json(401, { error: "unauthorized" });
        const user = await authUser(token);
        if (!user || user.is_anonymous) return json(401, { error: "registered_account_required" });
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json(400, { error: "invalid_checkout" });

        const cpfCnpj = digits(parsed.data.cpfCnpj);
        const fullName = parsed.data.fullName.trim().replace(/\s+/g, " ");
        if ((cpfCnpj.length !== 11 && cpfCnpj.length !== 14) || fullName.split(" ").filter(Boolean).length < 2) {
          return json(400, { error: "invalid_payer_data" });
        }

        // This independent product remains Sandbox-only until its credentials are homologated.
        const apiKey = process.env["ASAAS_SANDBOX_API_KEY"];
        const webhookToken = process.env["ASAAS_SANDBOX_WEBHOOK_TOKEN"];
        const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
        const supabaseUrl = process.env["SUPABASE_URL"];
        if (!apiKey || !webhookToken || !serviceRoleKey || !supabaseUrl) {
          return json(503, { error: "recipes_payment_not_configured" });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const admin = supabaseAdmin as any;
        const { data: profile, error: profileError } = await admin.from("profiles")
          .select("id,email,full_name,age,onboarded,asaas_sandbox_customer_id,plan")
          .eq("id", user.id).maybeSingle();
        if (profileError || !profile?.onboarded || profile.age == null || !profile.full_name?.trim()) {
          return json(409, { error: "onboarding_required" });
        }

        const amount = prices[parsed.data.billingPeriod];
        const externalReference = crypto.randomUUID();
        const { data: order, error: orderError } = await admin.from("billing_orders").insert({
          user_id: user.id,
          plan: "recipes_plus",
          amount,
          external_reference: externalReference,
          billing_period: parsed.data.billingPeriod,
          payment_method: "CREDIT_CARD",
          status: "pending",
        }).select("id,external_reference").single();
        if (orderError || !order) {
          console.error("[recipes-billing] order insert failed", orderError?.message);
          return json(500, { error: "could_not_create_order" });
        }

        const apiBase = "https://api-sandbox.asaas.com/v3";
        const asaasRequest = async (path: string, method: "GET" | "POST" | "PUT", body?: unknown) => {
          const response = await fetch(`${apiBase}${path}`, {
            method,
            headers: { "Content-Type": "application/json", accept: "application/json", "User-Agent": "Chequetto-Recipes", access_token: apiKey },
            ...(body ? { body: JSON.stringify(body) } : {}),
          });
          const result = await response.json().catch(() => ({})) as Record<string, any>;
          return { response, result };
        };

        try {
          let customerId = typeof profile.asaas_sandbox_customer_id === "string" ? profile.asaas_sandbox_customer_id : "";
          if (customerId) {
            const check = await asaasRequest(`/customers/${encodeURIComponent(customerId)}`, "GET");
            if (!check.response.ok && check.response.status !== 404) throw new Error("asaas_customer_lookup_failed");
            if (check.response.status === 404) customerId = "";
          }
          if (!customerId) {
            const lookup = await asaasRequest(`/customers?externalReference=${encodeURIComponent(user.id)}&limit=1`, "GET");
            if (!lookup.response.ok) throw new Error("asaas_customer_lookup_failed");
            const existing = Array.isArray(lookup.result["data"]) ? lookup.result["data"][0] : null;
            if (typeof existing?.id === "string") customerId = existing.id;
            else {
              const created = await asaasRequest("/customers", "POST", {
                name: fullName, cpfCnpj, externalReference: user.id, notificationDisabled: false,
                ...(profile.email ? { email: profile.email } : {}),
              });
              if (!created.response.ok || typeof created.result["id"] !== "string") throw new Error("asaas_customer_create_failed");
              customerId = created.result["id"];
            }
            const { error } = await admin.from("profiles").update({ asaas_sandbox_customer_id: customerId }).eq("id", user.id);
            if (error) throw new Error("customer_persistence_failed");
          }

          const updated = await asaasRequest(`/customers/${encodeURIComponent(customerId)}`, "PUT", {
            name: fullName, cpfCnpj, ...(profile.email ? { email: profile.email } : {}),
          });
          if (!updated.response.ok) throw new Error("asaas_customer_update_failed");

          const appUrl = (process.env["APP_URL"] ?? "https://www.chequetto.online").replace(/\/$/, "");
          const created = await asaasRequest("/subscriptions", "POST", {
            customer: customerId,
            billingType: "UNDEFINED",
            value: amount,
            nextDueDate: nextDueDate(),
            cycle: cycles[parsed.data.billingPeriod],
            description: `Chequetto Receitas - ${parsed.data.billingPeriod}`,
            externalReference,
            callback: {
              successUrl: `${appUrl}/receitas?payment=processing`,
              cancelUrl: `${appUrl}/receitas?payment=canceled`,
            },
          });
          if (!created.response.ok || typeof created.result["id"] !== "string") throw new Error("asaas_subscription_failed");
          const subscriptionId = created.result["id"] as string;
          await admin.from("billing_orders").update({
            asaas_subscription_id: subscriptionId, asaas_customer_id: customerId, updated_at: new Date().toISOString(),
          }).eq("id", order.id);
          const { error: subscriptionError } = await admin.from("billing_subscriptions").upsert({
            asaas_subscription_id: subscriptionId, billing_order_id: order.id, user_id: user.id, plan: "recipes_plus", status: "active",
          }, { onConflict: "asaas_subscription_id" });
          if (subscriptionError) throw new Error("subscription_persistence_failed");

          const payments = await asaasRequest(`/subscriptions/${encodeURIComponent(subscriptionId)}/payments?limit=10`, "GET");
          const payment = Array.isArray(payments.result["data"]) ? payments.result["data"][0] : null;
          const paymentUrl = typeof payment?.invoiceUrl === "string" ? payment.invoiceUrl : "";
          if (!payments.response.ok || !paymentUrl) throw new Error("first_payment_not_ready");
          await admin.from("billing_orders").update({
            asaas_payment_id: typeof payment.id === "string" ? payment.id : null,
            checkout_url: paymentUrl, updated_at: new Date().toISOString(),
          }).eq("id", order.id);
          return json(200, { paymentUrl });
        } catch (error) {
          await admin.from("billing_orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", order.id);
          console.error("[recipes-billing] Asaas checkout failed", error instanceof Error ? error.message : "unknown");
          return json(502, { error: error instanceof Error ? error.message : "asaas_unavailable" });
        }
      },
    },
  },
});
