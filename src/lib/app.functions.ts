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

export const completeOnboarding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => onboardingSchema.parse(d))
  .handler(async ({ data, context }) => {
    const ai = await import("@/lib/ai.server");
    // O trigger on_auth_user_created normalmente cria o perfil. Em contas antigas,
    // sessões anônimas ou projetos onde o trigger ainda não foi aplicado, porém,
    // a linha pode estar ausente. Garanta-a sem sobrescrever perfil/plano existente.
    const profileEmail = typeof context.claims.email === "string" ? context.claims.email : null;
    const { error: ensureProfileError } = await context.supabase
      .from("profiles")
      .upsert(
        { id: context.userId, email: profileEmail, plan: "trial" },
        { onConflict: "id", ignoreDuplicates: true },
      );
    if (ensureProfileError) {
      console.error("Could not ensure onboarding profile", ensureProfileError);
      throw new Error("Não foi possível preparar seu perfil. Seus dados continuam preenchidos; tente novamente.");
    }

    const appClient = context.supabase as SupabaseClient<AppDatabase>;
    const { data: existing, error: existingError } = await appClient
      .from("profiles")
      .select("onboarded, full_name, age, welcome_message, plan")
      .eq("id", context.userId)
      .maybeSingle();
    if (existingError || !existing) {
      console.error("Could not load onboarding profile", existingError);
      throw new Error("Não foi possível carregar seu perfil. Seus dados continuam preenchidos; tente novamente.");
    }
    if (existing.onboarded && existing.full_name?.trim() && existing.age !== null && existing.age !== undefined) {
      return { greeting: existing.welcome_message ?? `Welcome back, ${existing.full_name}.` };
    }

    let engine: Awaited<ReturnType<typeof ai.resolveEngine>>;
    try {
      engine = await ai.resolveEngine(context.userId, existing.plan ?? "trial");
    } catch {
      engine = { kind: "lovable" };
    }
    const first = data.fullName.split(" ")[0];
    const fallback = `# Bem-vindo, ${first}! ✨\n\nEu sou a Chequetto, criada pelo Sandro. Estou aqui para ajudar com conhecimento, estudos, organização e projetos, com uma conversa acolhedora e madura. Por onde começamos?`;
    let greeting = fallback;
    try {
      const { CHEQUETTO_IDENTITY } = await import("@/lib/chequetto-persona");
      const out = await Promise.race([
        ai.completeText(
          engine,
          `${CHEQUETTO_IDENTITY}\nYou are meeting this person for the first time. Write in the language with code "${data.language}". Be warm, welcoming and concise (about 80-120 words), with a mature, cultured, gentle tone. Never mention adolescent games (such as Dota 2), gaming culture, childish examples, cartoons, toys, or childlike jokes in this greeting. The person shared the name ${first} and age ${data.age}; use these details respectfully and only when natural. Do not infer personality, health, beliefs or life circumstances from age, and do not invent personal facts.`,
          `Welcome ${first} to Chequetto. Introduce yourself, explain that you can help with everyday questions, learning, organization and projects, and invite the person to start with whatever they need.`,
        ),
        new Promise<string>((r) => setTimeout(() => r(""), 12000)),
      ]);
      if (out?.trim()) greeting = out;
    } catch (e) {
      console.error("greeting failed, using fallback", e);
    }

    const { error: saveError } = await appClient.rpc("complete_user_onboarding", {
      _full_name: data.fullName,
      _age: data.age,
      _language: data.language,
      _welcome_message: greeting,
      _guest_messages: data.guestMessages ?? [],
    });
    if (saveError) {
      // A RPC pode falhar por divergência de migration/assinatura. Não deixe a
      // pessoa parecer cadastrada sem garantir os campos exigidos pelo checkout.
      console.error("complete_user_onboarding failed; applying profile fallback", saveError);
    }

    // Confirma os dados essenciais diretamente com service role. O checkout
    // consulta esta mesma linha em profiles e exige onboarded, full_name e age.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const adminClient = supabaseAdmin as SupabaseClient<AppDatabase>;
    const { data: savedProfile, error: profileSaveError } = await adminClient
      .from("profiles")
      .update({
        full_name: data.fullName.trim(),
        age: data.age,
        language: data.language,
        welcome_message: greeting,
        onboarded: true,
      })
      .eq("id", context.userId)
      .select("id, full_name, age, onboarded")
      .maybeSingle();

    if (profileSaveError || !savedProfile ||
        !savedProfile.onboarded ||
        !savedProfile.full_name?.trim() ||
        savedProfile.age === null || savedProfile.age === undefined) {
      console.error("Could not confirm completed onboarding profile", profileSaveError);
      throw new Error("O servidor não conseguiu confirmar seu cadastro. Seus dados foram mantidos; tente novamente.");
    }

    if (data.referralId && data.referralId !== context.userId) {
      const { error: referralError } = await appClient.rpc("register_referral_pending", { _referrer: data.referralId });
      if (referralError) console.warn("Referral registration pending failed", referralError.message);
    }
    return { greeting };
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