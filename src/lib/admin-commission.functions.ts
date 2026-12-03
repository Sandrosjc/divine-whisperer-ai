import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getAffiliateCommissionLedger = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("affiliate_commissions")
      .select("id, affiliate_id, referred_user_id, provider_payment_id, asaas_subscription_id, payment_amount, commission_rate, commission_amount, payment_kind, status, paid_at, created_at")
      .order("created_at", { ascending: false })
      .limit(5000);

    if (error) {
      if (error.code === "42P01" || error.code === "PGRST205") {
        return { configured: false, commissions: [] };
      }
      throw new Error("Não foi possível consultar o livro de comissões.");
    }
    return { configured: true, commissions: data ?? [] };
  });
