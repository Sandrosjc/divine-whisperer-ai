import { createFileRoute } from "@tanstack/react-router";
import { authUser } from "@/server/supabase-rest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppDatabase } from "@/lib/app-database";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});

export const Route = createFileRoute("/api/billing/start-trial")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
        if (!token) return json(401, { error: "unauthorized" });
        const user = await authUser(token);
        if (!user || user.is_anonymous) return json(401, { error: "registered_account_required" });

        const { data: profile, error: readError } = await (supabaseAdmin as SupabaseClient<AppDatabase>)
          .from("profiles")
          .select("id,plan,full_name,onboarded,trial_started_at")
          .eq("id", user.id)
          .maybeSingle();
        if (readError || !profile?.onboarded || !profile.full_name?.trim()) {
          return json(409, { error: "onboarding_required" });
        }
        if (profile.trial_started_at || profile.plan !== "trial") {
          return json(409, { error: "trial_already_used" });
        }

        const startedAt = new Date();
        const endsAt = new Date(startedAt.getTime() + 7 * 24 * 60 * 60 * 1000);
        const { data: updated, error: updateError } = await (supabaseAdmin as SupabaseClient<AppDatabase>)
          .from("profiles")
          .update({
            plan: "pro_trial",
            trial_started_at: startedAt.toISOString(),
            trial_ends_at: endsAt.toISOString(),
          })
          .eq("id", user.id)
          .is("trial_started_at", null)
          .eq("plan", "trial")
          .select("id")
          .maybeSingle();

        if (updateError || !updated) return json(409, { error: "trial_already_used" });
        return json(200, { success: true, trialEndsAt: endsAt.toISOString() });
      },
    },
  },
});
