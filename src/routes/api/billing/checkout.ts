import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authUser } from "@/server/supabase-rest";
import { PLAN_CATALOG, getAsaasCycle, getBillingPrice, type BillingPeriod } from "@/lib/plan-catalog";

const Body = z.object({
  plan: z.enum(["social", "student", "culinary", "family", "smart_home", "professionals", "business"]),
  billingPeriod: z.enum(["monthly", "quarterly", "annual"]),
  paymentMethod: z.enum(["CREDIT_CARD", "PIX", "BOLETO"]).default("CREDIT_CARD"),
  cpfCnpj: z.string().optional(),
  fullName: z.string().optional(),
});
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});
function nextDueDate() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
function digits(value: string) { return value.replace(/\D/g, ""); }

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

        const { plan: planId, billingPeriod, paymentMethod } = parsed.data;
        const plan = PLAN_CATALOG.find((p) => p.dbPlan === planId);
        if (!plan || plan.price <= 0) return json(400, { error: "invalid_plan" });
        const amount = getBillingPrice(plan, billingPeriod as BillingPeriod);
        const asaasCycle = getAsaasCycle(billingPeriod as BillingPeriod);
        const cpfCnpj = digits(parsed.data.cpfCnpj ?? "");
        if (paymentMethod !== "CREDIT_CARD" && cpfCnpj.length !== 11 && cpfCnpj.length !== 14) {
          return json(400, { error: "invalid_cpf_cnpj" });
        }

        const apiKey = process.env["ASAAS_API_KEY"];
        const webhookToken = process.env["ASAAS_WEBHOOK_TOKEN"];
        const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
        const environment = (process.env["ASAAS_ENV"] ?? "production").toLowerCase();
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
          .select("id,email,full_name,age,onboarded,asaas_customer_id")
          .eq("id", user.id)
          .maybeSingle();
        const payerName = (parsed.data.fullName?.trim() || profile?.full_name?.trim() || "").trim();
        if (parsed.data.fullName?.trim() && profile) {
          const { error: nameUpdateError } = await admin.from("profiles").update({ full_name: payerName }).eq("id", user.id);
          if (nameUpdateError) {
            console.error("[billing] could not sync payer name", nameUpdateError.message);
            return json(500, { error: "profile_name_update_failed" });
          }
          profile.full_name = payerName;
        }
        if (profileError || !profile?.onboarded || !payerName || profile.age == null) {
          console.error("[billing] profile not ready for checkout", {
            profileQueryError: profileError?.message ?? null,
            profileFound: !!profile,
            onboarded: profile?.onboarded ?? null,
            hasFullName: !!profile?.full_name?.trim(),
            hasAge: profile?.age != null,
            userId: user.id,
          });
          return json(409, { error: "onboarding_required" });
        }

        const externalReference = crypto.randomUUID();
        const { data: order, error: orderError } = await admin
          .from("billing_orders")
          .insert({
            user_id: user.id,
            plan: plan.dbPlan,
            amount,
            external_reference: externalReference,
            billing_period: billingPeriod,
            payment_method: paymentMethod,
            status: "pending",
          })
          .select("id,external_reference")
          .single();
        if (orderError || !order) {
          console.error("[billing] could not create order", orderError?.message);
          return json(500, { error: "could_not_create_order" });
        }

        const asaasRequest = async (path: string, method: "GET" | "POST", body?: unknown) => {
          const response = await fetch(`${apiBase}${path}`, {
            method,
            headers: { "Content-Type": "application/json", accept: "application/json", "User-Agent": "Chequetto-AI", access_token: apiKey },
            ...(body ? { body: JSON.stringify(body) } : {}),
          });
          const result = await response.json().catch(() => ({})) as Record<string, any>;
          return { response, result };
        };

        if (paymentMethod === "CREDIT_CARD") {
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
            const { response, result } = await asaasRequest("/checkouts", "POST", payload);
            if (!response.ok || typeof result.id !== "string") {
              await admin.from("billing_orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", order.id);
              console.error("[billing] Asaas checkout failed", response.status, result.errors?.[0]?.description ?? "unknown error");
              return json(502, { error: "asaas_checkout_failed" });
            }
            const checkoutUrl = `${checkoutHost}/checkoutSession/show?id=${encodeURIComponent(result.id)}`;
            const { error: updateError } = await admin.from("billing_orders").update({ asaas_checkout_id: result.id, checkout_url: checkoutUrl, updated_at: new Date().toISOString() }).eq("id", order.id);
            if (updateError) return json(500, { error: "checkout_persistence_failed" });
            return json(200, { checkoutUrl });
          } catch (error) {
            await admin.from("billing_orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", order.id);
            console.error("[billing] Asaas checkout request failed", error instanceof Error ? error.message : "unknown");
            return json(502, { error: "asaas_unavailable" });
          }
        }

        try {
          let customerId = typeof profile.asaas_customer_id === "string" ? profile.asaas_customer_id : "";

          // Customer IDs are environment-specific. Validate any saved ID against the
          // currently configured Asaas API before reusing it (e.g. after sandbox -> production).
          if (customerId) {
            const validation = await asaasRequest(`/customers/${encodeURIComponent(customerId)}`, "GET");
            if (!validation.response.ok) {
              if (validation.response.status === 404) {
                console.warn("[billing] saved Asaas customer does not exist in current environment; resolving again", {
                  environment,
                  status: validation.response.status,
                });
                customerId = "";
              } else {
                await admin.from("billing_orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", order.id);
                console.error("[billing] Asaas saved customer validation failed", validation.response.status, validation.result.errors?.[0]?.description ?? JSON.stringify(validation.result).slice(0, 500));
                return json(502, { error: "asaas_customer_lookup_failed" });
              }
            }
          }

          if (!customerId) {
            const lookup = await asaasRequest(`/customers?externalReference=${encodeURIComponent(user.id)}&limit=1`, "GET");
            if (!lookup.response.ok) {
              await admin.from("billing_orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", order.id);
              console.error("[billing] Asaas customer lookup failed", lookup.response.status, lookup.result.errors?.[0]?.description ?? JSON.stringify(lookup.result).slice(0, 500));
              return json(502, { error: "asaas_customer_lookup_failed" });
            }
            if (Array.isArray(lookup.result.data) && typeof lookup.result.data[0]?.id === "string") {
              customerId = lookup.result.data[0].id;
            } else {
              const customerPayload = {
                name: payerName,
                cpfCnpj,
                externalReference: user.id,
                notificationDisabled: false,
                ...(profile.email ? { email: profile.email } : {}),
              };
              const created = await asaasRequest("/customers", "POST", customerPayload);
              if (!created.response.ok || typeof created.result.id !== "string") {
                await admin.from("billing_orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", order.id);
                console.error("[billing] Asaas customer creation failed", created.response.status, created.result.errors?.[0]?.description ?? JSON.stringify(created.result).slice(0, 500));
                return json(502, { error: "asaas_customer_create_failed" });
              }
              customerId = created.result.id;
            }
            const { error: customerLinkError } = await admin.from("profiles").update({ asaas_customer_id: customerId }).eq("id", user.id);
            if (customerLinkError) {
              await admin.from("billing_orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", order.id);
              console.error("[billing] could not link Asaas customer", customerLinkError.message);
              return json(500, { error: "customer_persistence_failed" });
            }
          }

          const subscriptionPayload = {
            customer: customerId,
            billingType: paymentMethod,
            value: amount,
            nextDueDate: nextDueDate(),
            cycle: asaasCycle,
            description: `Chequetto - Plano ${plan.name} - ${billingPeriod}`,
            externalReference: order.external_reference,
            pixAutomaticAuthorizationMode: "OPTIONAL",
            callback: {
              successUrl: `${appUrl}/plans?payment=processing`,
              cancelUrl: `${appUrl}/plans?payment=canceled`,
            },
          };
          const createdSubscription = await asaasRequest("/subscriptions", "POST", subscriptionPayload);
          if (!createdSubscription.response.ok || typeof createdSubscription.result.id !== "string") {
            await admin.from("billing_orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", order.id);
            console.error("[billing] Asaas subscription failed", createdSubscription.response.status, createdSubscription.result.errors?.[0]?.description ?? "unknown");
            return json(502, { error: "asaas_subscription_failed" });
          }

          const subscriptionId = createdSubscription.result.id as string;
          await admin.from("billing_orders").update({
            asaas_subscription_id: subscriptionId,
            asaas_customer_id: customerId,
            updated_at: new Date().toISOString(),
          }).eq("id", order.id);
          const { error: subscriptionSaveError } = await admin.from("billing_subscriptions").upsert({
            asaas_subscription_id: subscriptionId,
            billing_order_id: order.id,
            user_id: user.id,
            plan: plan.dbPlan,
            status: "active",
          }, { onConflict: "asaas_subscription_id" });
          if (subscriptionSaveError) {
            console.error("[billing] subscription persistence failed", subscriptionSaveError.message);
            return json(500, { error: "subscription_persistence_failed" });
          }

          const payments = await asaasRequest(`/subscriptions/${encodeURIComponent(subscriptionId)}/payments?limit=10`, "GET");
          const firstPayment = Array.isArray(payments.result.data) ? payments.result.data[0] : null;
          const paymentUrl = typeof firstPayment?.invoiceUrl === "string" ? firstPayment.invoiceUrl : "";
          if (!payments.response.ok || !paymentUrl) {
            console.error("[billing] first subscription payment not available yet", subscriptionId);
            return json(503, { error: "first_payment_not_ready" });
          }
          await admin.from("billing_orders").update({
            asaas_payment_id: typeof firstPayment.id === "string" ? firstPayment.id : null,
            checkout_url: paymentUrl,
            updated_at: new Date().toISOString(),
          }).eq("id", order.id);
          return json(200, { paymentUrl });
        } catch (error) {
          console.error("[billing] Asaas subscription request failed", error instanceof Error ? error.message : "unknown");
          await admin.from("billing_orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", order.id);
          return json(502, { error: "asaas_unavailable" });
        }
      },
    },
  },
});
