import { createFileRoute } from "@tanstack/react-router";
import { authUser } from "@/server/supabase-rest";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const Route = createFileRoute("/api/billing/cancel-trial")({
  server: { handlers: { POST: async ({ request }) => {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return Response.json({ error:"unauthorized" }, { status:401 });
    const user = await authUser(token);
    if (!user || user.is_anonymous) return Response.json({ error:"registered_account_required" }, { status:401 });
    const apiKey = process.env["ASAAS_API_KEY"];
    if (!apiKey) return Response.json({ error:"payment_not_configured" }, { status:503 });
    const env = process.env["ASAAS_ENV"] === "sandbox" ? "sandbox" : "production";
    const base = env === "production" ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3";
    const admin = supabaseAdmin as any;
    const { data: order } = await admin.from("billing_orders").select("id,asaas_subscription_id,asaas_checkout_id,status")
      .eq("user_id",user.id).not("asaas_checkout_id","is",null).not("asaas_subscription_id","is",null)
      .in("status",["pending","paid"]).order("created_at",{ascending:false}).limit(1).maybeSingle();
    if (!order?.asaas_subscription_id) return Response.json({ error:"trial_subscription_not_found" }, { status:404 });
    const response = await fetch(base+"/subscriptions/"+encodeURIComponent(order.asaas_subscription_id), {
      method:"DELETE", headers:{ accept:"application/json", "User-Agent":"Chequetto-AI", access_token:apiKey }
    });
    if (!response.ok) return Response.json({ error:"asaas_cancel_failed" }, { status:502 });
    await admin.from("billing_subscriptions").update({ status:"canceled",updated_at:new Date().toISOString() }).eq("asaas_subscription_id",order.asaas_subscription_id);
    await admin.from("billing_orders").update({ status:"canceled",updated_at:new Date().toISOString() }).eq("id",order.id);
    await admin.from("profiles").update({ plan:"trial" }).eq("id",user.id).eq("plan","pro_trial");
    return Response.json({ success:true });
  } } }
});
