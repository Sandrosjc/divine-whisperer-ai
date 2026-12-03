import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || !data) throw new Error("Forbidden");
}

export const getAdminDashboardData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [visits, profiles, orders, subscriptions, referrals] = await Promise.all([
      supabaseAdmin.from("page_visits").select("id, visitor_hash, path, day, created_at").order("created_at", { ascending: false }).limit(5000),
      supabaseAdmin.from("profiles").select("id, email, full_name, plan, created_at").order("created_at", { ascending: false }).limit(2000),
      supabaseAdmin.from("billing_orders").select("id, user_id, plan, amount, status, created_at, paid_at, asaas_subscription_id").order("created_at", { ascending: false }).limit(2000),
      supabaseAdmin.from("billing_subscriptions").select("asaas_subscription_id, user_id, plan, status, created_at, updated_at").order("created_at", { ascending: false }).limit(2000),
      supabaseAdmin.from("referral_events").select("id, referrer_id, referred_id, status, created_at, updated_at").order("created_at", { ascending: false }).limit(2000),
    ]);
    return {
      visits: visits.error ? [] : visits.data ?? [],
      profiles: profiles.error ? [] : profiles.data ?? [],
      orders: orders.error ? [] : orders.data ?? [],
      subscriptions: subscriptions.error ? [] : subscriptions.data ?? [],
      referrals: referrals.error ? [] : referrals.data ?? [],
      availability: {
        visits: !visits.error, profiles: !profiles.error, orders: !orders.error,
        subscriptions: !subscriptions.error, referrals: !referrals.error,
      },
    };
  });
