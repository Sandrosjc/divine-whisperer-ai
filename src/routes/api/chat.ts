import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { authUser, insertRow, rpc, selectRows } from "@/server/supabase-rest";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const Body = z.object({ message: z.string().min(1).max(8000), language: z.string().max(20) });

type Profile = Database["public"]["Tables"]["profiles"]["Row"] & { age: number | null; trial_ends_at: string | null };

/** Approved daily caps are enforced by the database RPC. */
const DAY_LIMIT = 10;

function json(status: number, error: string) {
  return new Response(JSON.stringify({ error }), { status, headers: { "Content-Type": "application/json" } });
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace("Bearer ", "");
        if (!token) return json(401, "Unauthorized");
        const u = await authUser(token);
        if (!u) return json(401, "Unauthorized");
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json(400, "Invalid message");

        const ai = await import("@/lib/ai.server");
        const userId = u.id;

        const readProfile = async () => {
          const rows = await selectRows<Profile[]>(`profiles?id=eq.${userId}&select=*`, token);
          return rows?.[0] ?? null;
        };
        let profile = await readProfile();
        if (!profile) return json(404, "Profile missing");
        if (!profile.onboarded || !profile.full_name?.trim()) {
          return json(409, "ONBOARDING_REQUIRED");
        }
        if (profile.plan === "pro_trial" && profile.trial_ends_at && Date.now() >= Date.parse(profile.trial_ends_at)) {
          const { error: expiryError } = await supabaseAdmin.from("profiles").update({ plan: "trial" }).eq("id", userId);
          if (expiryError) console.error("[trial] expiry update failed", expiryError.message);
          profile.plan = "trial";
        }

        // Limites por plano: o grátis tem 10 mensagens/dia; os limites pagos
        // preservam os valores existentes. A RPC contabiliza atomicamente no UTC.
        const caps: Record<string, number> = { trial: DAY_LIMIT, free: DAY_LIMIT, pro_trial: 500, social: 50, student: 70, family: 100, smart_home: 150, recipes_plus: 150, professionals: 200, business: 500 };
        const quotaLimit = profile.plan === "lifetime" ? 500 : (caps[profile.plan ?? "trial"] ?? DAY_LIMIT);
        const quota = await rpc<Array<{ allowed: boolean; used: number; plan: string }>>(
          "consume_chat_message",
          { _content: parsed.data.message, _limit: quotaLimit },
          token,
        );
        const result = quota?.[0];
        if (result?.plan === "suspended") return json(403, "Your account is suspended.");
        if (!result?.allowed) return new Response(JSON.stringify({ error: "DAILY_LIMIT", used: result.used, limit: quotaLimit, plan: result.plan }), { status: 402, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
        const cap = caps[result.plan] ?? (result.plan === "lifetime" ? -1 : DAY_LIMIT);
        const remaining = cap < 0 ? -1 : Math.max(0, cap - result.used);
        const creditRows = await selectRows<Array<{ balance: number }>>(`referral_credits?user_id=eq.${userId}&select=balance`, token).catch(() => []);
        const bonusBalance = creditRows?.[0]?.balance ?? 0;

        let engine: Awaited<ReturnType<typeof ai.resolveEngine>>;
        try {
          engine = await ai.resolveEngine(userId, profile.plan);
        } catch (e) {
          if (e instanceof ai.EngineError) return json(e.status, e.message);
          // Se a rotação de chaves do servidor falhar, usamos o provedor alternativo disponível.
          console.error("resolveEngine indisponível, usando IA padrão:", e);
          engine = { kind: "lovable" };
        }

        // A mensagem do usuário já foi gravada pela RPC da cota.
        const recent = await selectRows<Array<{ role: string; content: string }> | null>(
          `chat_messages?user_id=eq.${userId}&summarized=eq.false&select=role,content&order=created_at.desc&limit=16`,
          token,
        );
        const messages = (recent ?? []).reverse().map((m) => ({
          role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
          content: m.content,
        }));
        while (messages[0]?.role === "assistant") messages.shift();

        try {
          const [{ publicContext }, { firecrawlContext }] = await Promise.all([
            import("@/lib/public-knowledge.server"),
            import("@/lib/firecrawl.server"),
          ]);
          const lg = parsed.data.language.slice(0, 2);
          const [ref, webRef] = await Promise.all([
            publicContext(parsed.data.message, lg === "pt" || lg === "es" ? lg : "en"),
            firecrawlContext(parsed.data.message),
          ]);
          const { planSpecialization } = await import("@/lib/plan-catalog");
          const base = ai.persona(profile, parsed.data.language);
          const specialization = planSpecialization(profile.plan);
          const culinaryIntent = /\b(receita|receitas|culinária|culinário|cozinhar|cozinha|chef|ingrediente|ingredientes|modo de preparo|preparo|porções|pizza|bolo|pão|massa|molho|sobremesa|alimento|comida|jantar|almoço|lanche|cardápio|frigideira|assado|fritar)\b/i.test(parsed.data.message)
            || /\[Chequetto Receitas\s*\|/i.test(parsed.data.message)
            || /https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)/i.test(parsed.data.message);
          const chefInstructions = culinaryIntent ? "\n\nMODO AUTOMÁTICO CHEF DE COZINHA — ativado por intenção culinária ou pela jornada Chequetto Receitas:\nAtenda imediatamente como Chef de Cozinha da Chequetto, sem exigir clique, escolha de plano ou comando especial. Seja acolhedor, bem-humorado com leveza, sábio, prático e direto. Ajude com receitas, ingredientes, medidas, rendimento, substituições, técnicas e passo a passo. Pergunte quantas pessoas serão servidas quando isso alterar as quantidades; faça cálculos proporcionais e mostre as quantidades adaptadas. Ao receber link de vídeo, use somente informações que conseguir verificar; se não conseguir acessar o conteúdo ou confirmar medidas, diga isso com clareza e peça a transcrição ou os ingredientes. Nunca invente ingredientes, medidas, tempos ou etapas. Quando fizer sentido, apresente o vídeo da biblioteca Chequetto e convide a pessoa a conhecer /receitas sem pressionar. O modo básico de Chef funciona também no plano gratuito, respeitando a cota normal do plano.\n" : "";
          const context = [ref, webRef].filter(Boolean).join("\n\n");
          const instructions = [base, chefInstructions, `\n\nSpecialization for the user's active plan:\n${specialization}`, context ? `\n\nPublic facts and web search results (use only if relevant; cite source URLs briefly):\n${context}` : ""].join("\n");
          const answer = await ai.streamAnswer(engine, instructions, messages, async (text) => {
            try {
              await insertRow("chat_messages", { user_id: userId, role: "assistant", content: text }, token);
            } catch (error) {
              console.error("save assistant failed", error);
            }
            await ai.compressMemory(engine, userId).catch((e) => console.error("compress failed", e));
          });
          if (remaining < 0) return answer;
          const headers = new Headers(answer.headers);
          headers.set("X-Chequetto-Remaining", String(remaining + bonusBalance));
          headers.set("X-Chequetto-Daily-Limit", String(cap));
          headers.set("X-Chequetto-Plan", result.plan);
          return new Response(answer.body, { status: answer.status, headers });
        } catch (e) {
          if (e instanceof ai.EngineError) return json(e.status, e.message);
          console.error(e);
          return json(500, "Chequetto could not answer right now.");
        }
      },
    },
  },
});
