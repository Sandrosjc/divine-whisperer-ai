import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { streamText, type ModelMessage } from "ai";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { CHEQUETTO_IDENTITY } from "@/lib/chequetto-persona";

const GATEWAY = "https://ai.gateway.lovable.dev/v1";
const LOVABLE_MODEL = "openai/gpt-6-astra";
// Cota gratuita padronizada: 15 mensagens diárias após o cadastro.
export const TRIAL_MESSAGE_LIMIT = 15;

export type Engine =
  | { kind: "openrouter"; keys: string[]; drafts: string[]; refine: string; source: "pool" | "byok" }
  | { kind: "lovable" };

export class EngineError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

function lovableModel() {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new EngineError("AI is not configured.", 500);
  const provider = createOpenAI({
    baseURL: GATEWAY,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
  });
  return provider.responses(LOVABLE_MODEL);
}

const lovableOptions = {
  openai: {
    store: false,
    forceReasoning: true,
    reasoningEffort: "low",
    reasoningSummary: "auto",
    include: ["reasoning.encrypted_content"],
  },
} as const;

function openrouterModel(key: string, model: string) {
  return createOpenAICompatible({
    name: "openrouter",
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: key,
    headers: { "HTTP-Referer": "https://chequetto.app", "X-Title": "Chequetto" },
  })(model);
}

/** Round-robin: advances the shared pointer and returns keys ordered from it. */
async function rotatePool(keys: string[], startIndex: number) {
  const next = (startIndex + 1) % Math.max(keys.length, 1);
  await supabaseAdmin.from("app_settings").update({ rotation_index: next }).eq("id", 1);
  return keys.map((_, i) => keys[(startIndex + i) % keys.length] as string);
}

export async function resolveEngine(userId: string, plan: string): Promise<Engine> {
  const { data: settings } = await supabaseAdmin.from("app_settings").select("*").eq("id", 1).single();
  const drafts = (settings?.draft_models ?? []).filter(Boolean).slice(0, 3);
  const refine = settings?.refine_model || "anthropic/claude-sonnet-4.5";

  if (plan === "suspended") throw new EngineError("Your account is suspended.", 403);
  if (plan === "lifetime") {
    const { data: k } = await supabaseAdmin.from("user_api_keys").select("openrouter_key").eq("user_id", userId).maybeSingle();
    if (!k?.openrouter_key) throw new EngineError("NEEDS_BYOK", 402);
    return { kind: "openrouter", keys: [k.openrouter_key], drafts, refine, source: "byok" };
  }

  if (plan === "trial") {
    const { count } = await supabaseAdmin
      .from("chat_messages")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("role", "user");
    // Testing phase: trial limit suspended (count kept for display only).
    void count;
  }

  const pool = (settings?.openrouter_keys ?? []).filter(Boolean);
  if (pool.length) {
    const keys = await rotatePool(pool, settings?.rotation_index ?? 0);
    return { kind: "openrouter", keys, drafts, refine, source: "pool" };
  }
  return { kind: "lovable" };
}

/** Runs a one-shot generation, trying each key in turn; falls back to built-in AI for the pool. */
export async function completeText(engine: Engine, instructions: string, prompt: string, model?: string, opts?: { maxTokens?: number }): Promise<string> {
  if (engine.kind === "openrouter") {
    for (const key of engine.keys) {
      try {
        const r = streamText({ model: openrouterModel(key, model ?? engine.refine), instructions, prompt, maxRetries: 0 });
        const text = await r.text;
        if (text.trim()) return text;
      } catch (e) {
        console.error("openrouter call failed", e);
      }
    }
    if (engine.source === "byok") throw new EngineError("Your OpenRouter key was rejected. Check it in Settings.", 402);
  }
  const { poolComplete } = await import("@/lib/provider-pool.server");
  const pooled = await poolComplete([{ role: "system", content: instructions }, { role: "user", content: prompt }], opts?.maxTokens ?? 900, 12000);
  if (pooled?.text.trim()) return pooled.text;
  const r = streamText({ model: lovableModel(), instructions, prompt, providerOptions: lovableOptions, maxRetries: 0 });
  return await r.text;
}

/** Multi-model pipeline: parallel drafts → cross-validated, refined final answer streamed back. */
export async function streamAnswer(engine: Engine, instructions: string, messages: ModelMessage[], onFinish: (text: string) => Promise<void>, opts?: { clara?: boolean; onRegistro?: ((r: import("@/lib/clara/memory.server").Registro) => Promise<void>) | undefined; onUsage?: ((tokens: number) => Promise<void>) | undefined; economy?: boolean | undefined; sample?: boolean | undefined }) {
  // Professora Clara: roteador em camadas (rápida, pedagógica, avançada) sobre as chaves do pool, com contexto comprimido.
  if (opts?.clara) {
    const { claraComplete } = await import("@/lib/clara/router.server");
    const history = messages.flatMap((m) =>
      typeof m.content === "string" && m.content.trim() ? [{ role: m.role === "assistant" ? ("assistant" as const) : ("user" as const), content: m.content }] : [],
    );
    // Camada zero: perguntas sobre o app respondidas localmente, sem gastar token.
    const { localAnswer, busyReply } = await import("@/lib/clara/knowledge");
    const lastUser = [...history].reverse().find((m) => m.role === "user")?.content ?? "";
    const local = localAnswer(lastUser);
    if (local) {
      await onFinish(local);
      return new Response(local, { headers: { "Content-Type": "text/plain; charset=utf-8", "X-Clara-Layer": "local" } });
    }
    // Modo economia (orçamento do dia quase no fim): sem a camada avançada.
    const r = await claraComplete(instructions, history, { registro: true, ...(opts.economy || opts.sample ? { maxTier: "pedagogical" as const } : {}), ...(opts.sample ? { maxTokensCap: 900 } : {}) });
    if (r?.text.trim()) {
      // O bloco técnico de registro é lido, validado e gravado; o aluno e o histórico só veem o texto limpo.
      const { extractRegistro } = await import("@/lib/clara/memory.server");
      const { clean, registro } = extractRegistro(r.text);
      if (clean.trim()) {
        const saves: Promise<unknown>[] = [onFinish(clean)];
        if (registro && opts.onRegistro) saves.push(opts.onRegistro(registro));
        if (opts.onUsage) saves.push(opts.onUsage(r.tokens));
        const done = await Promise.allSettled(saves);
        for (const d of done) if (d.status === "rejected") console.error("[clara] pós-resposta falhou:", d.reason instanceof Error ? d.reason.message : d.reason);
        return new Response(clean, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    }
    // Há chaves, mas nenhuma IA respondeu (limite ou queda): resposta amigável, sem erro técnico e sem poluir a memória.
    const { poolSize } = await import("@/lib/provider-pool.server");
    if (poolSize() > 0) {
      return new Response(busyReply(), { headers: { "Content-Type": "text/plain; charset=utf-8", "X-Clara-Layer": "busy" } });
    }
  }
  // Para a Clara, o pipeline caro de vários rascunhos + refino não entra nem como reserva (economia).
  if (!opts?.clara && engine.kind === "openrouter" && engine.drafts.length) {
    const lastUser = messages.filter((m) => m.role === "user").at(-1);
    const draftResults = await Promise.all(
      engine.drafts.map(async (m, i) => {
        const key = engine.keys[i % engine.keys.length] as string;
        try {
          const r = streamText({ model: openrouterModel(key, m), instructions, messages, maxRetries: 0 });
          return { model: m, text: await r.text };
        } catch (e) {
          console.error("draft failed", m, e);
          return null;
        }
      }),
    );
    const good = draftResults.filter((d): d is { model: string; text: string } => !!d && !!d.text.trim());
    if (good.length) {
      const refineInstructions = `${instructions}

You are the final refinement stage. Several expert drafts answered the user's latest message. Cross-check them, keep only what is accurate, merge the deepest insights, fix errors, and write ONE final answer in your own warm voice as Chequetto. Never mention drafts, models, or this process.

${good.map((d, i) => `--- Draft ${i + 1} ---\n${d.text}`).join("\n\n")}`;
      for (const key of engine.keys) {
        try {
          // Sem streaming aqui: assim uma falha do refino não vira resposta vazia e cai na reserva.
          const r = streamText({ model: openrouterModel(key, engine.refine), instructions: refineInstructions, messages: lastUser ? [lastUser] : messages, maxRetries: 0 });
          const text = await r.text;
          if (text.trim()) {
            await onFinish(text);
            return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
          }
        } catch (e) {
          console.error("refine failed", e);
        }
      }
      // Refino falhou: entrega o melhor rascunho em vez de perder a resposta.
      const best = good[0];
      if (best) {
        await onFinish(best.text);
        return new Response(best.text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    }
    if (engine.source === "byok") throw new EngineError("Your OpenRouter key was rejected. Check it in Settings.", 402);
  }
  const { poolComplete } = await import("@/lib/provider-pool.server");
  const pooled = await poolComplete([{ role: "system", content: instructions }, ...messages.map((m) => ({ role: m.role === "assistant" ? ("assistant" as const) : ("user" as const), content: typeof m.content === "string" ? m.content : "" }))], 900);
  if (pooled?.text.trim()) {
    await onFinish(pooled.text);
    return new Response(pooled.text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const r = streamText({
    model: lovableModel(),
    instructions,
    messages,
    providerOptions: lovableOptions,
    maxRetries: 0,
    onFinish: async ({ text }) => onFinish(text),
  });
  return r.toTextStreamResponse();
}

export function persona(p: { full_name?: string | null; birth_date?: string | null; city?: string | null; memory_summary?: string | null; plan?: string | null }, language: string) {
  const subscriberPlans = ["pro_trial", "social", "student", "family", "smart_home", "professionals", "business", "lifetime"];
  const subscriberDocumentRule = subscriberPlans.includes(p.plan ?? "")
    ? "\n\nDOCUMENTOS PARA ASSINANTES: quando o usuário pedir explicitamente um documento, relatório, tutorial ou análise extensa, você pode desenvolver a resposta até o limite máximo de 1.500 palavras, somente se a tarefa realmente exigir. 1.500 palavras é teto, nunca meta. Em conversas comuns, mantenha respostas curtas e proporcionais, normalmente em 2 a 4 frases."
    : "\n\nCONCISÃO: em conversas comuns, responda de forma curta e proporcional, normalmente em 2 a 4 frases. Não ofereça documentos extensos sem solicitação.";
  return `${CHEQUETTO_IDENTITY}${subscriberDocumentRule}
You are the user's partner for life: precise, kind and accurate. Use markdown when helpful.

Always reply in the language with code "${language}" unless the user writes in another language — then mirror theirs.

About the user: name ${p.full_name ?? "unknown"}, born ${p.birth_date ?? "unknown"}, from ${p.city ?? "unknown"}. Address them by first name naturally (not every message).

Long-term memory of past conversations (compressed):
${p.memory_summary || "(none yet)"}`;
}

/** Compresses older history into a compact semantic summary to cut tokens. */
const CLARA_MEMORY_PROMPT = "Você mantém a ficha de estudo de um aluno da Professora Clara. Responda SOMENTE com a ficha, compacta (máximo 220 palavras), nos campos: Objetivo (concurso/órgão/cargo/banca/data da prova, ou ENEM); Nível; Disciplinas estudadas; Pontos fortes; Dificuldades e erros recorrentes (assunto: tipo de erro); Redação (nota estimada e competência mais fraca); Último ponto da aula e próximo passo; Como o aluno gosta de aprender. Funda com a ficha existente, tire redundâncias, ignore conversa social e não invente nada.";

export async function compressMemory(engine: Engine, userId: string, opts?: { clara?: boolean }) {
  const { data: rows } = await supabaseAdmin
    .from("chat_messages")
    .select("id, role, content")
    .eq("user_id", userId)
    .eq("summarized", false)
    .order("created_at");
  if (!rows || rows.length <= 16) return;
  const older = rows.slice(0, rows.length - 6);
  const { data: prof } = await supabaseAdmin.from("profiles").select("memory_summary").eq("id", userId).single();
  const transcript = older.map((m) => `${m.role}: ${m.content.slice(0, 2000)}`).join("\n").slice(-10000);
  let summary: string;
  if (opts?.clara) {
    const { claraUtility } = await import("@/lib/clara/router.server");
    const out = await claraUtility(CLARA_MEMORY_PROMPT, `Ficha atual:\n${prof?.memory_summary || "(vazia)"}\n\nConversa nova para incorporar:\n${transcript}`, 700);
    // Se nenhuma IA respondeu, não marca as mensagens como resumidas: a próxima tentativa refaz.
    if (!out?.trim()) return;
    summary = out;
  } else {
    summary = await completeText(
      engine,
      "You compress conversation memory. Output an ultra-compact bullet list (max 180 words) of durable facts, preferences, goals, emotions, open threads and decisions about the user. Merge with existing memory, drop redundancy. No preamble.",
      `Existing memory:\n${prof?.memory_summary || "(none)"}\n\nNew conversation to fold in:\n${transcript}`,
    );
  }
  await supabaseAdmin.from("profiles").update({ memory_summary: summary.trim() }).eq("id", userId);
  await supabaseAdmin.from("chat_messages").update({ summarized: true }).in("id", older.map((m) => m.id));
}
