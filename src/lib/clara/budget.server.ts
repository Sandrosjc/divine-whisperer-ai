/**
 * Orçamento diário de tokens por aluno (teto de custo).
 * - Generoso por padrão: 400.000 tokens/dia nos planos pagos (≈ 100 a 130 respostas de aula), 150.000 no teste de 7 dias e 60.000 no gratuito.
 * - Três estados: ok → economia (a partir de 85%: a Clara fica na camada pedagógica, sem a avançada) → esgotado
 *   (resposta amigável, sem erro técnico e sem gastar IA). Volta à meia-noite de São Paulo.
 * - Se a tabela ainda não existir ou o banco falhar, NÃO bloqueia o aluno (falha aberta) e não quebra o chat.
 * Variáveis opcionais: CLARA_DAILY_TOKENS, CLARA_DAILY_TOKENS_FREE, CLARA_DAILY_MESSAGES.
 */
import { rpc, selectRows } from "@/server/supabase-rest";

export type Usage = { tokens: number; messages: number };
export type BudgetLevel = "ok" | "economy" | "exceeded";
type Env = Record<string, string | undefined>;

const num = (v: string | undefined, d: number) =>
  Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : d;

/** Tokens por dia conforme o plano. */
export function tokenLimit(plan: string | null | undefined, env: Env = process.env): number {
  const free = plan === "trial" || plan === "free" || plan == null;
  if (free) return num(env["CLARA_DAILY_TOKENS_FREE"], 60000);
  // Teste de 7 dias: orçamento próprio e menor, para o teste não consumir como um aluno pagante.
  if (plan === "pro_trial") return num(env["CLARA_DAILY_TOKENS_TRIAL"], 150000);
  return num(env["CLARA_DAILY_TOKENS"], 400000);
}

/** Mensagens por dia nos planos pagos da Clara (o gratuito continua com o limite que já existe). */
export function messageCap(current: number, env: Env = process.env): number {
  return Math.max(current, num(env["CLARA_DAILY_MESSAGES"], 150));
}

/** Amostra gratuita ÚNICA (não é por dia): quantas respostas de IA o aluno sem assinatura recebe no total. */
export function freeMessages(env: Env = process.env): number {
  return num(env["CLARA_FREE_MESSAGES"], 10);
}

export function budgetState(used: number, limit: number): { pct: number; level: BudgetLevel } {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return { pct, level: used >= limit ? "exceeded" : pct >= 85 ? "economy" : "ok" };
}

export const BUDGET_REPLY =
  "Você estudou bastante hoje, parabéns! Seu limite de estudo de hoje chegou ao fim e ele volta à meia-noite. Para o descanso também render: revise no papel o que errou hoje e amanhã a gente continua de onde parou.";

export const FREE_ENDED_REPLY =
  "Pronto, foi a sua amostra gratuita! Em poucas mensagens a gente já começou o seu diagnóstico e o seu plano. Se você assinar, eu guardo tudo isso na sua conta e continuo de onde paramos: caderno de erros, simulados, correção de redação e revisões nos dias certos. Os planos estão no menu Planos. Sem pressa: o que você já aprendeu aqui é seu.";

/** Consumo de toda a vida do aluno, ou null se não deu para ler (nesse caso não bloqueia). */
export async function getLifetimeUsage(token: string): Promise<Usage | null> {
  try {
    const rows = await rpc<{ tokens: number | string; messages: number | string }[]>(
      "clara_usage_total",
      {},
      token,
    );
    const r = rows?.[0];
    return r
      ? { tokens: Number(r.tokens) || 0, messages: Number(r.messages) || 0 }
      : { tokens: 0, messages: 0 };
  } catch {
    return null;
  }
}

/** Consumo de hoje, ou null se não deu para ler (nesse caso não bloqueia ninguém). */
export async function getUsage(token: string): Promise<Usage | null> {
  try {
    const rows = await rpc<{ tokens: number; messages: number }[]>("clara_usage_today", {}, token);
    const r = rows?.[0];
    return r
      ? { tokens: Number(r.tokens) || 0, messages: Number(r.messages) || 0 }
      : { tokens: 0, messages: 0 };
  } catch {
    return null;
  }
}

/** Soma o consumo de uma resposta. Nunca lança erro. */
export async function recordUsage(token: string, tokens: number): Promise<void> {
  try {
    await rpc("clara_usage_add", { _tokens: Math.max(0, Math.round(tokens)), _messages: 1 }, token);
  } catch (e) {
    console.error(
      "[clara-budget] não foi possível registrar o consumo:",
      e instanceof Error ? e.message : e,
    );
  }
}

/** Resumo para a tela "Meu progresso". */
export async function loadUsageSummary(userId: string, token: string) {
  let plan: string | null = null;
  try {
    plan =
      (
        await selectRows<{ plan: string | null }[]>(
          `profiles?id=eq.${userId}&select=plan&limit=1`,
          token,
        )
      )?.[0]?.plan ?? null;
  } catch {
    /* sem perfil: usa o limite do gratuito */
  }
  const usage = await getUsage(token);
  const limit = tokenLimit(plan);
  const st = budgetState(usage?.tokens ?? 0, limit);
  return {
    tokensUsed: usage?.tokens ?? 0,
    tokenLimit: limit,
    percent: st.pct,
    level: st.level,
    messagesToday: usage?.messages ?? 0,
  };
}
