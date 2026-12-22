import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authUser } from "@/server/supabase-rest";
import { PLAN_CATALOG, getAsaasCycle, getBillingPrice, type BillingPeriod } from "@/lib/plan-catalog";

const Body = z.object({
  plan: z.enum(["social", "student", "culinary", "family", "smart_home", "professionals", "business"]),
  billingPeriod: z.enum(["monthly", "quarterly", "annual"]),
  paymentMethod: z.enum(["CREDIT_CARD", "PIX", "BOLETO"]).default("CREDIT_CARD"),
  cpfCnpj: z.string().min(1),
  fullName: z.string().min(1),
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
        if (cpfCnpj.length !== 11 && cpfCnpj.length !== 14) {
          return json(400, { error: "invalid_cpf_cnpj" });
        }
        const submittedName = (parsed.data.fullName ?? "").trim().replace(/\s+/g, " ");
        if (submittedName.split(" ").filter(Boolean).length < 2) {
          return json(400, { error: "invalid_full_name" });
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
                const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const admin = supabaseAdmin as any;

        let { data: profile, error: profileError } = await admin
          .from("profiles")
          .select("id,email,full_name,asaas_customer_id")
          .eq("id", user.id)
          .maybeSingle();
        const missingAsaasColumn = (error: any) =>
          error?.code === "42703" || /asaas_customer_id.*(does not exist|schema cache|column)|column.*asaas_customer_id/i.test(String(error?.message ?? ""));
        if (profileError && missingAsaasColumn(profileError)) {
          console.warn("[billing] profiles.asaas_customer_id is unavailable; continuing without saved customer link");
          const fallback = await admin.from("profiles").select("id,email,full_name").eq("id", user.id).maybeSingle();
          profile = fallback.data ? { ...fallback.data, asaas_customer_id: null } : null;
          profileError = fallback.error;
        }
        const payerName = submittedName;
        if (profileError || !profile) {
          console.warn("[billing] profile lookup unavailable; continuing checkout with submitted payer data", profileError?.message ?? "profile not found");
          profile = { id: user.id, email: user.email ?? null, full_name: payerName, asaas_customer_id: null };
        }
        if (profile && parsed.data.fullName?.trim()) {
          const { error: nameUpdateError } = await admin.from("profiles").update({ full_name: payerName }).eq("id", user.id);
          if (nameUpdateError) console.warn("[billing] could not sync payer name; checkout continues", nameUpdateError.message);
          profile.full_name = payerName;
        }

        const externalReference = crypto.randomUUID();
        let order: { id?: string; external_reference: string } = { external_reference: externalReference };
        const orderInsert = await admin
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
          .maybeSingle();
        if (orderInsert.error || !orderInsert.data) {
          console.warn("[billing] billing_orders insert failed; checkout continues without local order", orderInsert.error?.message ?? "no row returned");
        } else {
          order = orderInsert.data;
        }

        const asaasRequest = async (path: string, method: "GET" | "POST" | "PUT", body?: unknown) => {
          const response = await fetch(`${apiBase}${path}`, {
            method,
            headers: { "Content-Type": "application/json", accept: "application/json", "User-Agent": "Chequetto-AI", access_token: apiKey },
            ...(body ? { body: JSON.stringify(body) } : {}),
          });
          const result = await response.json().catch(() => ({})) as Record<string, any>;
          return { response, result };
        };


        const updateOrder = async (values: Record<string, unknown>) => {
          if (!order.id) return;
          const saved = await admin.from("billing_orders").update(values).eq("id", order.id);
          if (saved.error) console.warn("[billing] optional billing_orders update failed", saved.error.message);
        };
        const extractCustomerId = (value: any): string => {
          if (!value || typeof value !== "object") return "";
          if (typeof value.id === "string" && /^cus_[A-Za-z0-9]+$/.test(value.id)) return value.id;
          for (const child of Object.values(value)) {
            if (child && typeof child === "object") {
              const found = extractCustomerId(child);
              if (found) return found;
            }
          }
          return "";
        };

        try {
          let customerId = typeof profile.asaas_customer_id === "string" ? profile.asaas_customer_id : "";

          if (customerId) {
            const validation = await asaasRequest("/customers/" + encodeURIComponent(customerId), "GET");
            if (!validation.response.ok) {
              console.warn("[billing] saved Asaas customer ID invalid in current environment; resolving by CPF/CNPJ", { environment, status: validation.response.status });
              customerId = "";
              const clearSavedId = await admin.from("profiles").update({ asaas_customer_id: null }).eq("id", user.id);
              if (clearSavedId.error) console.warn("[billing] could not clear optional stale Asaas customer ID; continuing with CPF/CNPJ lookup", clearSavedId.error.message);
            }
          }

          if (!customerId) {
            const cpfFormatted = cpfCnpj.length === 11
              ? cpfCnpj.replace(/^(\\d{3})(\\d{3})(\\d{3})(\\d{2})$/, "$1.$2.$3-$4")
              : cpfCnpj.replace(/^(\\d{2})(\\d{3})(\\d{3})(\\d{4})(\\d{2})$/, "$1.$2.$3/$4-$5");
            const findCustomer = async () => {
              const queries = [
                "/customers?cpfCnpj=" + encodeURIComponent(cpfCnpj) + "&limit=100",
                "/customers?cpfCnpj=" + encodeURIComponent(cpfFormatted) + "&limit=100",
                ...(profile.email ? ["/customers?email=" + encodeURIComponent(profile.email) + "&limit=100"] : []),
              ];
              for (const path of queries) {
                const found = await asaasRequest(path, "GET");
                if (!found.response.ok) {
                  console.warn("[billing] Asaas customer lookup failed; trying next lookup", found.response.status);
                  continue;
                }
                const rows = Array.isArray(found.result["data"]) ? found.result["data"] : [];
                const match = rows.find((item: any) =>
                  item && typeof item.id === "string" &&
                  ((digits(String(item.cpfCnpj ?? "")) === cpfCnpj) ||
                    (profile.email && String(item.email ?? "").toLowerCase() === String(profile.email).toLowerCase()))
                );
                if (match?.id) return match.id as string;
                if (rows.length === 1 && typeof rows[0]?.id === "string") return rows[0].id as string;
              }
              return "";
            };
            customerId = await findCustomer();

            if (!customerId) {
              const customerPayload = { name: payerName, cpfCnpj, externalReference: user.id, notificationDisabled: false, ...(profile.email ? { email: profile.email } : {}) };
              const created = await asaasRequest("/customers", "POST", customerPayload);
              customerId = created.response.ok ? extractCustomerId(created.result) : "";
              if (!customerId) {
                const duplicateText = JSON.stringify(created.result);
                const looksDuplicate = /já está cadastrado|já cadastrado|outro cliente|já existe|ja existe|already exists|duplicate|already registered|customerCpfCnpjAlreadyExists/i.test(duplicateText);
                if (looksDuplicate) {
                  console.warn("[billing] Asaas indicates an existing customer; scanning customer list");
                  for (let offset = 0; offset < 1000 && !customerId; offset += 100) {
                    const listed = await asaasRequest("/customers?limit=100&offset=" + offset, "GET");
                    if (!listed.response.ok || !Array.isArray(listed.result["data"])) break;
                    const match = listed.result["data"].find((item: any) =>
                      item && typeof item.id === "string" &&
                      ((digits(String(item.cpfCnpj ?? "")) === cpfCnpj) ||
                        (profile.email && String(item.email ?? "").toLowerCase() === String(profile.email).toLowerCase()))
                    );
                    if (match?.id) customerId = match.id;
                    if (listed.result["hasMore"] !== true) break;
                  }
                }
                if (!customerId) {
                  const details = created.result?.errors?.[0]?.description || "Erro no cadastro Asaas";
                  console.error("[billing] Asaas customer creation failed", created.response.status, details);
                  return json(400, { error: "asaas_customer_create_failed", details });
                }
              }
            }
            const { error: customerLinkError } = await admin.from("profiles").update({ asaas_customer_id: customerId }).eq("id", user.id);
            if (customerLinkError) console.warn("[billing] could not persist optional Asaas customer ID; checkout continues", customerLinkError.message);
          }

          // Atualiza também clientes já existentes para usar os dados informados nesta contratação.
          const customerUpdate = await asaasRequest(`/customers/${encodeURIComponent(customerId)}`, "PUT", {
            name: payerName,
            cpfCnpj,
            ...(profile.email ? { email: profile.email } : {}),
          });
          if (!customerUpdate.response.ok) {
            console.warn("[billing] Asaas customer update failed; continuing with resolved customer", customerUpdate.response.status, customerUpdate.result["errors"]?.[0]?.description ?? "unknown");
          }

          const subscriptionPayload = {
            customer: customerId,
            billingType: paymentMethod === "CREDIT_CARD" ? "UNDEFINED" : paymentMethod,
            value: amount,
            nextDueDate: nextDueDate(),
            cycle: asaasCycle,
            description: `Professora Clara - Acesso completo - ${billingPeriod}`,
            externalReference: order.external_reference ?? externalReference,
            pixAutomaticAuthorizationMode: "OPTIONAL",
            callback: {
              successUrl: `${appUrl}/plans?payment=processing`,
              cancelUrl: `${appUrl}/plans?payment=canceled`,
            },
          };
          const createdSubscription = await asaasRequest("/subscriptions", "POST", subscriptionPayload);
          if (!createdSubscription.response.ok || typeof createdSubscription.result["id"] !== "string") {
            await updateOrder({ status: "failed", updated_at: new Date().toISOString() });
            console.error("[billing] Asaas subscription failed", createdSubscription.response.status, createdSubscription.result["errors"]?.[0]?.description ?? "unknown");
            return json(400, { error: "asaas_subscription_failed", details: createdSubscription.result?.errors?.[0]?.description || "Erro na assinatura Asaas" });
          }

          const subscriptionId = createdSubscription.result["id"] as string;
          await updateOrder({
            asaas_subscription_id: subscriptionId,
            asaas_customer_id: customerId,
            updated_at: new Date().toISOString(),
          });
          const { error: subscriptionSaveError } = await admin.from("billing_subscriptions").upsert({
            asaas_subscription_id: subscriptionId,
            billing_order_id: order.id ?? null,
            user_id: user.id,
            plan: plan.dbPlan,
            status: "active",
          }, { onConflict: "asaas_subscription_id" });
          if (subscriptionSaveError) {
            console.warn("[billing] billing_subscriptions persistence failed; Asaas subscription remains payable", subscriptionSaveError.message);
          }

          const payments = await asaasRequest(`/subscriptions/${encodeURIComponent(subscriptionId)}/payments?limit=10`, "GET");
          const firstPayment = Array.isArray(payments.result["data"]) ? payments.result["data"][0] : null;
          const paymentUrl = typeof firstPayment?.invoiceUrl === "string" ? firstPayment.invoiceUrl : "";
          if (!payments.response.ok || !paymentUrl) {
            console.error("[billing] first subscription payment not available yet", subscriptionId);
            return json(503, { error: "first_payment_not_ready" });
          }
          await updateOrder({
            asaas_payment_id: typeof firstPayment.id === "string" ? firstPayment.id : null,
            checkout_url: paymentUrl,
            updated_at: new Date().toISOString(),
          });
          return json(200, { paymentUrl });
        } catch (error) {
          console.error("[billing] Asaas subscription request failed", error instanceof Error ? error.message : "unknown");
          await updateOrder({ status: "failed", updated_at: new Date().toISOString() });
          return json(502, { error: "asaas_unavailable" });
        }
      },
    },
  },
});
