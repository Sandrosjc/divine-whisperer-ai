import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { onboardingSchema } from "@/lib/onboarding-schema";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppDatabase } from "@/lib/app-database";

export const getMe = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { TRIAL_MESSAGE_LIMIT } = await import("@/lib/ai.server");
    const { data: profile } = await context.supabase.from("profiles").select("*").eq("id", context.userId).single();
    const today = new Date().toISOString().slice(0, 10);
    const { data: usage } = await (supabaseAdmin as SupabaseClient<AppDatabase>)
      .from("user_daily_usage")
      .select("count")
      .eq("user_id", context.userId)
      .eq("day", today)
      .maybeSingle();
    const { data: key } = await supabaseAdmin
      .from("user_api_keys")
      .select("openrouter_key")
      .eq("user_id", context.userId)
      .maybeSingle();
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { data: referralCredits } = await (context.supabase as any)
      .from("referral_credits")
      .select("balance")
      .eq("user_id", context.userId)
      .maybeSingle();
    return {
      profile,
      hasKey: !!key?.openrouter_key,
      keyPreview: key?.openrouter_key ? `…${key.openrouter_key.slice(-4)}` : null,
      used: usage?.count ?? 0,
      referralCredits: referralCredits?.balance ?? 0,
      trialLimit: TRIAL_MESSAGE_LIMIT,
      isAdmin: !!isAdmin,
    };
  });

export const getHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("chat_messages")
      .select("id, role, content, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(60);
    return (data ?? []).reverse();
  });

export const clearHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await context.supabase.from("chat_messages").delete().eq("user_id", context.userId);
    return { success: true };
  });

export const completeOnboarding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => onboardingSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const adminClient = supabaseAdmin as SupabaseClient<AppDatabase>;
    const profileEmail = typeof context.claims.email === "string" ? context.claims.email : null;
    const { error: ensureError } = await adminClient.from("profiles").upsert(
      { id: context.userId, email: profileEmail, plan: "trial" },
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (ensureError) throw new Error("Não foi possível preparar seu perfil.");
    const { error: profileError } = await adminClient.from("profiles").update({
      full_name: data.fullName.trim(),
      language: data.language,
      onboarded: true,
    }).eq("id", context.userId);
    if (profileError) throw new Error("Não foi possível salvar seu perfil.");
    if (data.guestMessages?.length) {
      const rows = data.guestMessages.map((m) => ({
        user_id: context.userId,
        role: m.role,
        content: m.content,
      }));
      const { error: historyError } = await adminClient.from("chat_messages").insert(rows);
      if (historyError) console.warn("Guest conversation transfer failed", historyError);
    }
    if (data.referralId && data.referralId !== context.userId) {
      const { error: referralError } = await (context.supabase as SupabaseClient<AppDatabase>).rpc("register_referral_pending", { _referrer: data.referralId });
      if (referralError) console.warn("Referral registration pending failed", referralError.message);
    }
    return { greeting: "" };
  });

export const setLanguage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ language: z.string().max(20) }).parse(d))
  .handler(async ({ data, context }) => {
    await context.supabase.from("profiles").update({ language: data.language }).eq("id", context.userId);
    return { ok: true };
  });

export const saveByokKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ key: z.string().trim().max(300) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (!data.key) {
      await supabaseAdmin.from("user_api_keys").delete().eq("user_id", context.userId);
      return { ok: true };
    }
    const check = await fetch("https://openrouter.ai/api/v1/key", { headers: { Authorization: `Bearer ${data.key}` } });
    if (!check.ok) throw new Error("OpenRouter rejected this key. Please double-check it.");
    await supabaseAdmin.from("user_api_keys").upsert({ user_id: context.userId, openrouter_key: data.key, updated_at: new Date().toISOString() });
    return { ok: true };
  });

export const redeemLicense = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ code: z.string().trim().toUpperCase().min(6).max(64) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: lic } = await supabaseAdmin
      .from("licenses")
      .update({ redeemed_by: context.userId, redeemed_at: new Date().toISOString() })
      .eq("code", data.code)
      .is("redeemed_by", null)
      .select()
      .maybeSingle();
    if (!lic) throw new Error("This code is invalid or has already been redeemed.");
    await supabaseAdmin.from("profiles").update({ plan: "lifetime" }).eq("id", context.userId);
    return { ok: true };
  });

export const translateUi = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ language: z.string().max(20), strings: z.record(z.string().max(80), z.string().max(400)).refine((o) => Object.keys(o).length <= 400, "too many") }).parse(d))
  .handler(async ({ data }) => {
    const ai = await import("@/lib/ai.server");
    let out = "";
    try {
      out = await ai.completeText(
        { kind: "lovable" },
        "You translate app interface strings. Return ONLY a JSON object with the same keys and translated values. Keep the brand name Chequetto unchanged. Keep {placeholders} unchanged.",
        `Translate to the language with code "${data.language}". Return JSON:\n${JSON.stringify(data.strings)}`,
        undefined,
        { maxTokens: 4000 },
      );
    } catch (e) {
      console.error("translateUi unavailable", e instanceof Error ? e.message : e);
      return data.strings;
    }
    const match = out.match(/\{[\s\S]*\}/);
    try {
      const parsed = JSON.parse(match?.[0] ?? "{}") as Record<string, unknown>;
      const clean: Record<string, string> = {};
      for (const k of Object.keys(data.strings)) clean[k] = typeof parsed[k] === "string" ? (parsed[k] as string) : (data.strings[k] ?? "");
      return clean;
    } catch {
      return data.strings;
    }
  });