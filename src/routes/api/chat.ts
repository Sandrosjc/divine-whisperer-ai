import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { authUser, insertRow, rpc, selectRows } from "@/server/supabase-rest";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const Body = z.object({ message: z.string().min(1).max(8000), language: z.string().max(20) });

type Profile = Database["public"]["Tables"]["profiles"]["Row"] & { age: number | null; trial_ends_at: string | null };

/** Approved daily caps are enforced by the database RPC. */
const DAY_LIMIT = 15;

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

        // Chave secreta colada no chat: interrompe antes da cota, que grava a mensagem no histórico.
        const { looksLikeSecret, SECRET_REPLY } = await import("@/lib/clara/guard");
        if (looksLikeSecret(parsed.data.message)) {
          return new Response(SECRET_REPLY, { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Clara-Layer": "guard" } });
        }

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

        // Limites por plano: o grátis tem 15 mensagens/dia; os limites pagos
        // preservam os valores existentes. A RPC contabiliza atomicamente no UTC.
        const { messageCap, budgetState, tokenLimit, getUsage, BUDGET_REPLY } = await import("@/lib/clara/budget.server");
        // Plano Estudante (Clara): limite de mensagens mais generoso; o teto de verdade é o orçamento diário de tokens.
        const caps: Record<string, number> = { trial: DAY_LIMIT, free: DAY_LIMIT, pro_trial: 500, social: 50, student: messageCap(70), family: 100, smart_home: 150, recipes_plus: 150, professionals: 200, business: 500 };
        const quotaLimit = profile.plan === "lifetime" ? 500 : (caps[profile.plan ?? "trial"] ?? DAY_LIMIT);
        // Orçamento diário de tokens (planos da Clara). Checado ANTES da cota para não gastar nem gravar a mensagem.
        const { isClaraPlan: claraPlanBudget } = await import("@/lib/clara/persona");
        let budgetLevel: "ok" | "economy" | "exceeded" = "ok";
        if (claraPlanBudget(profile.plan)) {
          // Plano gratuito: cota renovada diariamente, aplicada pela RPC abaixo (15 mensagens/dia).
          const usage = await getUsage(token);
          if (usage) budgetLevel = budgetState(usage.tokens, tokenLimit(profile.plan)).level;
          if (budgetLevel === "exceeded") {
            return new Response(BUDGET_REPLY, { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Clara-Layer": "budget", "X-Clara-Budget": "exceeded" } });
          }
        }
        const quota = await rpc<Array<{ allowed: boolean; used: number; plan: string }>>(
          "consume_chat_message",
          { _content: parsed.data.message, _limit: quotaLimit },
          token,
        );
        const result = quota?.[0];
        if (result?.plan === "suspended") return json(403, "Your account is suspended.");
        if (!result?.allowed) return new Response(JSON.stringify({ error: "DAILY_LIMIT", used: result?.used ?? 0, limit: quotaLimit, plan: result?.plan ?? profile.plan }), { status: 402, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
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
          const { isClaraPlan: claraPlan } = await import("@/lib/clara/persona");
          const { loadStudyContext } = await import("@/lib/clara/memory.server");
          const [ref, webRef, studyCtx] = await Promise.all([
            publicContext(parsed.data.message, lg === "pt" || lg === "es" ? lg : "en"),
            firecrawlContext(parsed.data.message),
            claraPlan(profile.plan) ? loadStudyContext(userId, token) : Promise.resolve(""),
          ]);
          const { planSpecialization } = await import("@/lib/plan-catalog");
          // Planos da Clara usam a identidade e o roteador da Clara; os demais planos seguem com a persona do Chequetto.
          const { isClaraPlan, buildClaraSystem } = await import("@/lib/clara/persona");
          const useClara = isClaraPlan(profile.plan);
          const base = useClara
            ? buildClaraSystem({ name: profile.full_name, memory: profile.memory_summary, language: parsed.data.language, study: studyCtx, sample: undefined })
            : ai.persona(profile, parsed.data.language);
          const specialization = useClara ? "" : planSpecialization(profile.plan);
          const culinaryIntent = /\b(receita|receitas|culinária|culinário|cozinhar|cozinha|chef|ingrediente|ingredientes|modo de preparo|preparo|porções|pizza|bolo|pão|massa|molho|sobremesa|alimento|comida|jantar|almoço|lanche|cardápio|frigideira|assado|fritar)\b/i.test(parsed.data.message)
            || /\[Chequetto Receitas\s*\|/i.test(parsed.data.message)
            || /https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)/i.test(parsed.data.message);
          // Na Clara, palavras como "massa" ou "alimento" são matéria de prova: o modo chef só liga pelo atalho explícito de Receitas.
          const wantsChef = useClara ? /\[Chequetto Receitas\s*\|/i.test(parsed.data.message) : culinaryIntent;
          const chefInstructions = wantsChef ? "\n\nMODO AUTOMÁTICO CHEF DE COZINHA — ativado por intenção culinária ou pela jornada Chequetto Receitas:\nAtenda imediatamente como Chef de Cozinha da Chequetto, sem exigir clique, escolha de plano ou comando especial. Seja acolhedor, bem-humorado com leveza, sábio, prático e direto. Ajude com receitas, ingredientes, medidas, rendimento, substituições, técnicas e passo a passo. Pergunte quantas pessoas serão servidas quando isso alterar as quantidades; faça cálculos proporcionais e mostre as quantidades adaptadas. Ao receber link de vídeo, use somente informações que conseguir verificar; se não conseguir acessar o conteúdo ou confirmar medidas, diga isso com clareza e peça a transcrição ou os ingredientes. Nunca invente ingredientes, medidas, tempos ou etapas. Quando fizer sentido, apresente o vídeo da biblioteca Chequetto e convide a pessoa a conhecer /receitas sem pressionar. O modo básico de Chef funciona também no plano gratuito, respeitando a cota normal do plano.\n" : "";
          const context = [ref, webRef].filter(Boolean).join("\n\n");
          let calcContext = "";
          if (useClara) {
            const { buildCalcContext } = await import("@/lib/clara/calc");
            calcContext = buildCalcContext(parsed.data.message);
          }
          let claraSearchContext = "";
          if (useClara) {
            try {
              const { needsWebSearch } = await import("@/lib/clara/search-trigger");
              if (needsWebSearch(parsed.data.message)) {
                const { searchWebAndPublicDatabases } = await import("@/lib/web-search.server");
                let timeout: ReturnType<typeof setTimeout> | undefined;
                try {
                  const result = await Promise.race([
                    searchWebAndPublicDatabases(parsed.data.message, parsed.data.language ?? "pt"),
                    new Promise<{ context: string }>((resolve) => {
                      timeout = setTimeout(() => resolve({ context: "" }), 8000);
                    }),
                  ]);
                  claraSearchContext = result.context ?? "";
                } finally {
                  if (timeout) clearTimeout(timeout);
                }
              }
            } catch (error) {
              console.warn("[chat] pesquisa externa indisponível:", error);
              claraSearchContext = "";
            }
          }
          let selfCheckRules = "";
          let scenarioRules = "";
          if (useClara) {
            const [{ buildSelfCheckRules }, { buildScenarioChecklist }] = await Promise.all([
              import("@/lib/clara/verify"),
              import("@/lib/clara/scenarios"),
            ]);
            selfCheckRules = buildSelfCheckRules({
              hasCalc: Boolean(calcContext),
              hasSearch: Boolean(claraSearchContext),
              isAdvanced: true,
            });
            scenarioRules = buildScenarioChecklist(parsed.data.message);
          }
          let editalContext = "";
          if (useClara) {
            try {
              const { prepararContextoEditais } = await import("@/lib/clara/editais/brief");
              const editalCtx = await prepararContextoEditais(parsed.data.message, { allowFetch: false });
              if (editalCtx?.context) editalContext = editalCtx.context;
            } catch (error) {
              console.warn("[chat] contexto de editais indisponível:", error);
            }
          }
          let enemContext = "";
          if (useClara) {
            const { detectEnemQuestionRequest, fetchEnemQuestion } = await import("@/lib/clara/enem.server");
            const enemHistoryContext = [...messages.map((message) => message.content), studyCtx].join("\n");
            const request = detectEnemQuestionRequest(parsed.data.message, enemHistoryContext);
            if (request) {
              const question = await fetchEnemQuestion({ ...request, random: true }).catch(() => null);
              if (question) {
                const { formatEnemQuestionForStudent } = await import("@/lib/clara/enem.server");
                const directQuestion = formatEnemQuestionForStudent(question, { pareto: Boolean(request.pareto) });
                // Não passar a questão pelo modelo: o servidor a entrega sem recusa ou paráfrase.
                await insertRow("chat_messages", { user_id: userId, role: "assistant", content: directQuestion }, token);
                return new Response(directQuestion, { status: 200, headers: {
                  "Content-Type": "text/plain; charset=utf-8",
                  "X-Clara-Layer": "enem-official",
                  "X-Chequetto-Remaining": String(remaining + bonusBalance),
                  "X-Chequetto-Daily-Limit": String(cap),
                  "X-Chequetto-Plan": result.plan,
                } });
              }
            }
          }
          const instructions = [base, chefInstructions, specialization ? "\n\nSpecialization for the user's active plan:\n" + specialization : "", context ? "\n\nPublic facts and web search results (use only if relevant; cite source URLs briefly):\n" + context : "", calcContext, claraSearchContext, selfCheckRules, scenarioRules, editalContext, enemContext].filter(Boolean).join("\n");
          if (request.headers.get("x-clara-stream") === "1" && useClara) {
            const { claraStream } = await import("@/lib/clara/router.server");
            const stream = await claraStream(instructions, messages, { registro: true });
            if (stream) {
              const { claraStreamResponse } = await import("@/lib/clara/stream.server");
              const streamed = claraStreamResponse(stream, async ({ clean, registro, tokens, interrupted }) => {
                const { recordUsage } = await import("@/lib/clara/budget.server");
                await recordUsage(token, tokens);
                if (!interrupted) {
                  try {
                    await insertRow("chat_messages", { user_id: userId, role: "assistant", content: clean }, token);
                  } catch (error) {
                    console.error("save assistant failed", error);
                  }
                  if (registro) {
                    try {
                      const { applyRegistro } = await import("@/lib/clara/memory.server");
                      await applyRegistro(registro, { userId, token, message: parsed.data.message });
                    } catch (error) {
                      console.error("apply Clara memory failed", error);
                    }
                  }
                  await ai.compressMemory(engine, userId, { clara: true }).catch((e) => console.error("compress failed", e));
                }
              });
              if (remaining < 0) return streamed;
              const headers = new Headers(streamed.headers);
              headers.set("X-Chequetto-Remaining", String(remaining + bonusBalance));
              headers.set("X-Chequetto-Daily-Limit", String(cap));
              headers.set("X-Chequetto-Plan", result.plan);
              return new Response(streamed.body, { status: streamed.status, headers });
            }
          }
          const answer = await ai.streamAnswer(engine, instructions, messages, async (text) => {
            try {
              await insertRow("chat_messages", { user_id: userId, role: "assistant", content: text }, token);
            } catch (error) {
              console.error("save assistant failed", error);
            }
            await ai.compressMemory(engine, userId, { clara: useClara }).catch((e) => console.error("compress failed", e));
          }, {
            clara: useClara,
            economy: budgetLevel === "economy",
            sample: false,
            onUsage: useClara
              ? async (tokens) => {
                  const { recordUsage } = await import("@/lib/clara/budget.server");
                  await recordUsage(token, tokens);
                }
              : undefined,
            onRegistro: useClara
              ? async (registro) => {
                  const { applyRegistro } = await import("@/lib/clara/memory.server");
                  await applyRegistro(registro, { userId, token, message: parsed.data.message });
                }
              : undefined,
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
