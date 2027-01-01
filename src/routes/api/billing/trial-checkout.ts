import { createFileRoute } from "@tanstack/react-router";
import { authUser } from "@/server/supabase-rest";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const Route = createFileRoute("/api/billing/trial-checkout")({
  server: { handlers: { POST: async ({ request }) => {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return Response.json({ error: "unauthorized" }, { status: 401 });
    const user = await authUser(token);
    if (!user || user.is_anonymous) return Response.json({ error: "registered_account_required" }, { status: 401 });
    const input = await request.json().catch(() => ({})) as { fullName?: string; cpfCnpj?: string };
    const fullName = String(input.fullName ?? "").trim();
    const cpfCnpj = String(input.cpfCnpj ?? "").replace(/\D/g, "");
    if (fullName.split(/\s+/).length < 2 || ![11,14].includes(cpfCnpj.length)) return Response.json({ error: "invalid_data" }, { status: 400 });
    const env = process.env["ASAAS_ENV"] === "sandbox" ? "sandbox" : "production";
    const apiKey = process.env["ASAAS_API_KEY"];
    if (!apiKey) return Response.json({ error: "payment_not_configured" }, { status: 503 });
    const admin = supabaseAdmin as any;
    const { data: profile } = await admin.from("profiles").select("id,email,plan,trial_started_at").eq("id", user.id).maybeSingle();
    if (!profile || profile.plan !== "trial" || profile.trial_started_at) return Response.json({ error: "trial_already_used" }, { status: 409 });
    const reference = crypto.randomUUID();
    const { data: order, error } = await admin.from("billing_orders").insert({ user_id:user.id, plan:"pro", amount:39.90, external_reference:reference, billing_period:"monthly", payment_method:"CREDIT_CARD", status:"pending" }).select("id").single();
    if (error || !order) return Response.json({ error:"could_not_create_order" }, { status:500 });
    const due = new Date(Date.now()+7*86400000).toISOString().slice(0,10);
    const base = env === "production" ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3";
    const app = (process.env["APP_URL"] ?? "https://www.chequetto.online").replace(/\/$/,"");
    const response = await fetch(base+"/checkouts", { method:"POST", headers:{ "Content-Type":"application/json", accept:"application/json", "User-Agent":"Chequetto-AI", access_token:apiKey }, body:JSON.stringify({
      billingTypes:["CREDIT_CARD"], chargeTypes:["RECURRENT"], minutesToExpire:60, externalReference:reference,
      callback:{ successUrl:app+"/plans?payment=processing", cancelUrl:app+"/plans/teste?payment=canceled", expiredUrl:app+"/plans/teste?payment=expired" },
      items:[{ name:"Chequetto - Plano Mensal", description:"7 dias grátis; depois R$ 39,90 por mês", quantity:1, value:29.90 }],
      customerData:{ name:fullName, email:user.email ?? profile.email, cpfCnpj },
      subscription:{ cycle:"MONTHLY", nextDueDate:due }
    }) });
    const result = await response.json().catch(()=>({})) as { id?:string };
    if (!response.ok || !result.id) { await admin.from("billing_orders").update({ status:"failed" }).eq("id",order.id); return Response.json({ error:"asaas_checkout_failed" },{status:502}); }
    const checkoutUrl = "https://asaas.com/checkoutSession/show?id="+encodeURIComponent(result.id);
    await admin.from("billing_orders").update({ asaas_checkout_id:result.id, checkout_url:checkoutUrl }).eq("id",order.id);
    return Response.json({ checkoutUrl });
  } } }
});
