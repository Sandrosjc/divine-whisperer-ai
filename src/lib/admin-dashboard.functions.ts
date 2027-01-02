import { createServerFn } from "@tanstack/react-start";
import { requireAdminSession } from "@/lib/admin-session.server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppDatabase } from "@/lib/app-database";

export const getAdminDashboardData = createServerFn({ method: "GET" })
  .middleware([requireAdminSession])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as SupabaseClient<AppDatabase>;
    const [visits, visitStats, profiles, orders, subscriptions, referrals] = await Promise.all([
      admin.from("page_visits").select("id, visitor_hash, path, day, created_at, country_code, region_code, city, device_type, browser, operating_system, referrer_source").gte("created_at", "2026-12-24T03:00:00.000Z").order("created_at", { ascending: false }).limit(5000),
      admin.rpc("admin_page_visits_stats"),
      admin.from("profiles").select("id, email, full_name, plan, created_at").order("created_at", { ascending: false }).limit(2000),
      admin.from("billing_orders").select("id, user_id, plan, amount, status, created_at, paid_at, asaas_subscription_id").order("created_at", { ascending: false }).limit(2000),
      admin.from("billing_subscriptions").select("asaas_subscription_id, user_id, plan, status, created_at, updated_at").order("created_at", { ascending: false }).limit(2000),
      admin.from("referral_events").select("id, referrer_id, referred_id, status, created_at, updated_at").order("created_at", { ascending: false }).limit(2000),
    ]);
    return {
      visits: visits.error ? [] : visits.data ?? [],
      visitStats: visitStats.error ? null : {
        total: Number(visitStats.data?.[0]?.total ?? 0),
        unique: Number(visitStats.data?.[0]?.unique_visitors ?? 0),
        firstTimeToday: Number(visitStats.data?.[0]?.first_time_today ?? 0),
      },
      profiles: profiles.error ? [] : profiles.data ?? [],
      orders: orders.error ? [] : orders.data ?? [],
      subscriptions: subscriptions.error ? [] : subscriptions.data ?? [],
      referrals: referrals.error ? [] : referrals.data ?? [],
      availability: {
        visits: !visits.error, uniqueVisitors: !visitStats.error, profiles: !profiles.error, orders: !orders.error,
        subscriptions: !subscriptions.error, referrals: !referrals.error,
      },
    };
  });
