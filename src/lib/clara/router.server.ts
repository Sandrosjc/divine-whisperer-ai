/**
 * Roteador da Clara: decide a CAMADA de cada pedido, comprime o contexto e escolhe provedor/modelo.
 * Camadas:
 *  - simple      → conversa social curtíssima (modelo leve, contexto mínimo)
 *  - pedagogical → aulas, exercícios, correções (padrão; nunca sacrifica a qualidade do ensino)
 *  - advanced    → redação, cálculo, raciocínio lógico, legislação, editais longos (melhores modelos)
 * Usa só as chaves que já existem no pool (Gemini, Mistral, Groq, OpenRouter); o Grok só entra com CLARA_ALLOW_GROK=1.
 * Se uma camada falhar por completo, desce para a anterior em vez de deixar o aluno sem resposta.
 */
import { poolCompleteWith, poolStreamWith, type ChatMsg } from "@/lib/provider-pool.server";
import { CLARA_REGISTRO_RULES, claraTierHint, type Tier } from "@/lib/clara/persona";

export type { Tier };
export type ClaraStream = {
  chunks: AsyncIterable<string>;
  provider: string;
  model: string;
  usage?: () => number;
  inTokens: number;
};
export type Task =
  | "conversa"
  | "aula"
  | "exercicio"
  | "correcao"
  | "redacao"
  | "edital"
  | "raciocinio"
  | "legislacao";
export type Turn = { role: "user" | "assistant"; content: string };

// ---------- 1. Classificação (sem gastar uma chamada de IA) ----------
const SOCIAL =
  /^\s*(oi+|ol[aá]|e a[ií]|bom dia|boa tarde|boa noite|obrigad[oa]|valeu|tchau|at[eé] (mais|logo|amanh[aã]))\b[\s!.,?]*$/i;
const ESSAY =
  /(reda[cç][aã]o|dissertativ|proposta de interven[cç][aã]o|compet[eê]ncia|repert[oó]rio sociocultural)/i;
const MATH =
  /(\d\s*[-+*/x×÷^=]\s*\d|resolv|calcul|equa[cç][aã]o|probabilidad|porcentag|propor[cç][aã]o|racioc[ií]nio l[oó]gico|proposi[cç][oõ]|tabela[- ]verdade|combinat[oó]ri|an[aá]lise combinat|geometri|fun[cç][aã]o|logaritm|trigonometri|estequiometri|cinem[aá]tic|termodin[aâ]mic|circuito|juros|estat[ií]stic|mediana|matriz|progress[aã]o)/i;
const LAW =
  /(\bart(igo)?\.?\s*\d+|\blei\s*(n[º°.]?\s*)?\d|constitui[cç][aã]o|s[uú]mula|jurisprud|\bCF\/?88\b|c[oó]digo (penal|civil|de processo)|\bCPP\b|\bCPC\b|\bCLT\b|\bSTF\b|\bSTJ\b)/i;
const EDITAL = /(edital|conte[uú]do program[aá]tico|cronograma|plano de estudos?)/i;
const EXERCISE = /(quest[aã]o|quest[oõ]es|exerc[ií]cio|simulado|gabarito|alternativa)/i;

const RANK: Record<Tier, number> = { simple: 0, pedagogical: 1, advanced: 2 };
const maxTierOf = (a: Tier, b: Tier): Tier => (RANK[a] >= RANK[b] ? a : b);

function heavy(text: string): Tier | null {
  if (LAW.test(text)) return "advanced";
  if (MATH.test(text) && /\d/.test(text)) return "advanced";
  return null;
}

export function classify(history: Turn[]): { tier: Tier; task: Task } {
  const last = [...history].reverse().find((m) => m.role === "user")?.content ?? "";
  const prev = [...history].reverse().find((m) => m.role === "assistant")?.content ?? "";
  const len = last.length;

  if (SOCIAL.test(last) && len < 40) return { tier: "simple", task: "conversa" };
  if (len >= 500 && (ESSAY.test(last) || ESSAY.test(prev) || len >= 1200))
    return { tier: "advanced", task: "redacao" };
  if (EDITAL.test(last) && len >= 500) return { tier: "advanced", task: "edital" };
  if (LAW.test(last)) return { tier: "advanced", task: "legislacao" };
  if (MATH.test(last) && /\d/.test(last)) return { tier: "advanced", task: "raciocinio" };

  // Resposta curta a uma pergunta/exercício da Clara: é correção, e herda a dificuldade do exercício.
  const pending = /\?\s*$/.test(prev.trim()) || /\b(alternativ|letra|gabarito|a\)|b\))/i.test(prev);
  if (pending && len < 300)
    return { tier: maxTierOf("pedagogical", heavy(prev) ?? "pedagogical"), task: "correcao" };

  return { tier: "pedagogical", task: EXERCISE.test(last) ? "exercicio" : "aula" };
}

// ---------- 2. Configuração das camadas ----------
type TierConfig = {
  maxTokens: number;
  keepTurns: number;
  spread: number;
  timeoutMs: number;
  deadlineMs: number;
  order: string[];
  models: Record<string, string[]>;
};

// Os nomes de modelo são o melhor palpite e podem ser trocados por variável (CLARA_<PROVEDOR>_<CAMADA>_MODELS).
// Se o provedor disser que um modelo não existe, o pool passa sozinho ao próximo da lista.
export const TIERS: Record<Tier, TierConfig> = {
  simple: {
    maxTokens: 500,
    keepTurns: 2,
    spread: 1,
    timeoutMs: 8000,
    deadlineMs: 20000,
    order: ["groq", "gemini", "mistral", "openrouter"],
    models: {
      groq: ["openai/gpt-oss-20b", "llama-3.3-70b-versatile"],
      gemini: ["gemini-2.5-flash-lite", "gemini-2.5-flash"],
      mistral: ["mistral-small-latest", "open-mistral-nemo"],
      openrouter: ["openai/gpt-oss-20b:free", "meta-llama/llama-3.3-70b-instruct:free"],
    },
  },
  pedagogical: {
    maxTokens: 1600,
    keepTurns: 6,
    spread: 1,
    timeoutMs: 15000,
    deadlineMs: 35000,
    order: ["groq", "gemini", "mistral", "openrouter"],
    models: {
      gemini: ["gemini-2.5-flash", "gemini-2.5-flash-lite"],
      mistral: ["mistral-medium-latest", "mistral-small-latest"],
      groq: ["openai/gpt-oss-120b", "llama-3.3-70b-versatile"],
      openrouter: ["meta-llama/llama-3.3-70b-instruct:free", "google/gemma-3-27b-it:free"],
    },
  },
  advanced: {
    maxTokens: 3200,
    keepTurns: 8,
    spread: 1,
    timeoutMs: 22000,
    deadlineMs: 45000,
    order: ["groq", "gemini", "mistral", "openrouter"],
    models: {
      gemini: ["gemini-2.5-pro", "gemini-2.5-flash"],
      mistral: ["mistral-large-latest", "mistral-medium-latest", "mistral-small-latest"],
      groq: ["openai/gpt-oss-120b", "llama-3.3-70b-versatile"],
      openrouter: ["meta-llama/llama-3.3-70b-instruct:free", "openai/gpt-oss-20b:free"],
    },
  },
};
const FOUR = ["gemini", "mistral", "groq", "openrouter"];

type Env = Record<string, string | undefined>;
const csv = (v: string | undefined) =>
  (v ?? "")
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

/** Provedores permitidos, na ordem da camada (CLARA_ORDER_<CAMADA> troca a ordem). Grok só com CLARA_ALLOW_GROK=1. */
export function providersFor(tier: Tier, env: Env = process.env): string[] {
  const wanted = csv(env[`CLARA_ORDER_${tier.toUpperCase()}`]);
  const base = wanted.length ? wanted : TIERS[tier].order;
  const allowed = new Set(env["CLARA_ALLOW_GROK"] === "1" ? [...FOUR, "grok"] : FOUR);
  const out = base.filter((p) => allowed.has(p));
  for (const p of allowed) if (!out.includes(p)) out.push(p);
  return out;
}

export function modelsFor(tier: Tier, env: Env = process.env): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [id, list] of Object.entries(TIERS[tier].models)) {
    const o = csv(env[`CLARA_${id.toUpperCase()}_${tier.toUpperCase()}_MODELS`]);
    out[id] = o.length ? o : list;
  }
  return out;
}

/** Gira os primeiros `spread` provedores para dividir a carga entre IAs sem perder a preferência de qualidade. */
export function rotateTop(order: string[], spread: number, salt: number): string[] {
  const n = Math.min(spread, order.length);
  if (n < 2) return order;
  const r = salt % n;
  const top = order.slice(0, n);
  return [...top.slice(r), ...top.slice(0, r), ...order.slice(n)];
}

// ---------- 3. Compressão de contexto ----------
export const estimateTokens = (msgs: ChatMsg[]) =>
  Math.ceil(msgs.reduce((n, m) => n + m.content.length, 0) / 3.6);

const tidy = (s: string) =>
  s
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
const cut = (s: string, cap: number) => (s.length > cap ? `${s.slice(0, cap)} […]` : s);

/**
 * Janela por camada. A última fala do aluno vai inteira (redação/questão colada não pode ser cortada);
 * o último enunciado da Clara vai quase inteiro (o aluno está respondendo a ele); o resto vira resumo curto.
 */
export function buildClaraMessages(
  system: string,
  history: Turn[],
  tier: Tier,
  task: Task = "aula",
): ChatMsg[] {
  const clean = history.filter((m) => m.content?.trim());
  let recent = clean.slice(-TIERS[tier].keepTurns);
  while (recent.length && recent[0]?.role !== "user") recent = recent.slice(1);
  if (!recent.length) {
    const lu = [...clean].reverse().find((m) => m.role === "user");
    if (lu) recent = [lu];
  }
  const older = clean.slice(0, Math.max(0, clean.length - recent.length));
  const lastIdx = recent.length - 1;
  const lastAssistantIdx = recent.map((m) => m.role).lastIndexOf("assistant");
  const essay = task === "redacao";

  const body: ChatMsg[] = recent.map((m, i) => {
    const cap =
      m.role === "user"
        ? i === lastIdx
          ? 12000
          : essay
            ? 6000
            : 800
        : i === lastAssistantIdx
          ? 3500
          : essay
            ? 2000
            : 450;
    return { role: m.role, content: cut(tidy(m.content), cap) };
  });

  const digest = older
    .map(
      (m) =>
        `${m.role === "user" ? "Aluno" : "Clara"}: ${tidy(m.content).replace(/\s+/g, " ").slice(0, 90)}`,
    )
    .join(" | ")
    .slice(0, 900);
  const sys = [
    system,
    claraTierHint(tier),
    digest ? `Antes nesta conversa (resumo): ${digest}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  return [{ role: "system", content: sys }, ...body];
}

/** O chat mostra texto simples: tira marcas de markdown que escaparem. */
export function plainify(text: string): string {
  return text
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/(^|[\s(])\*(?!\s)([^*\n]+?)(?<!\s)\*(?=[\s).,;:!?]|$)/g, "$1$2")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ---------- 4. Execução ----------
export type ClaraResult = {
  text: string;
  provider: string;
  model: string;
  tier: Tier;
  task: Task;
  ms: number;
  inTokens: number;
  /** Tokens gastos nesta resposta (o número do provedor, ou uma estimativa). */
  tokens: number;
};
export type ClaraOptions = {
  /** Camada mais alta permitida (ex.: visitantes ficam na pedagógica). */
  maxTier?: Tier;
  /** Teto de tokens de resposta (ex.: visitantes). */
  maxTokensCap?: number;
  /** Aluno logado: pede à IA o bloco invisível de registro (fora da camada rápida). */
  registro?: boolean;
  /** Quanto tempo no total antes de desistir (padrão 55 s). */
  totalDeadlineMs?: number;
};

let salt = 0;

export async function claraComplete(
  system: string,
  history: Turn[],
  opts: ClaraOptions = {},
): Promise<ClaraResult | null> {
  const t0 = Date.now();
  const envDeadline = Number(process.env["CLARA_DEADLINE_MS"]);
  const total = opts.totalDeadlineMs ?? (envDeadline >= 8000 ? envDeadline : 55000);
  const found = classify(history);
  const task = found.task;
  let tier = found.tier;
  if (opts.maxTier && RANK[tier] > RANK[opts.maxTier]) tier = opts.maxTier;
  const chain: Tier[] = (["advanced", "pedagogical", "simple"] as Tier[]).filter(
    (t) => RANK[t] <= RANK[tier],
  );

  for (const t of chain) {
    const left = total - (Date.now() - t0);
    if (left < 4000) break;
    const cfg = TIERS[t];
    const sys = opts.registro && t !== "simple" ? `${system}\n\n${CLARA_REGISTRO_RULES}` : system;
    const messages = buildClaraMessages(sys, history, t, task);
    const r = await poolCompleteWith(
      messages,
      Math.min(cfg.maxTokens, opts.maxTokensCap ?? cfg.maxTokens),
      {
        providers: rotateTop(providersFor(t), cfg.spread, salt++),
        models: modelsFor(t),
        tierKey: t,
        precompressed: true,
        maxAttempts: 14,
        timeoutMs: cfg.timeoutMs,
        deadlineMs: Math.min(cfg.deadlineMs, left),
      },
    );
    if (r) {
      const ms = Date.now() - t0;
      const inTokens = estimateTokens(messages);
      const tokens = r.tokens ?? inTokens + Math.ceil(r.text.length / 3.6);
      // Só metadados: nunca o conteúdo da conversa nem chaves.
      console.info(
        "[clara]",
        JSON.stringify({
          tier: t,
          asked: tier,
          task,
          provider: r.provider,
          model: r.model,
          ms,
          inTokens,
          tokens,
        }),
      );
      return {
        text: plainify(r.text),
        provider: r.provider,
        model: r.model,
        tier: t,
        task,
        ms,
        inTokens,
        tokens,
      };
    }
  }
  return null;
}


/** Streaming da Clara com os mesmos limites, classificação e fallback de camada. */
export async function claraStream(
  system: string,
  history: Turn[],
  opts: ClaraOptions = {},
): Promise<ClaraStream | null> {
  const t0 = Date.now();
  const envDeadline = Number(process.env["CLARA_DEADLINE_MS"]);
  const total = opts.totalDeadlineMs ?? (envDeadline >= 8000 ? envDeadline : 55000);
  const found = classify(history);
  const task = found.task;
  let tier = found.tier;
  if (opts.maxTier && RANK[tier] > RANK[opts.maxTier]) tier = opts.maxTier;
  const chain: Tier[] = (["advanced", "pedagogical", "simple"] as Tier[]).filter((t) => RANK[t] <= RANK[tier]);

  for (const t of chain) {
    const left = total - (Date.now() - t0);
    if (left < 4000) break;
    const cfg = TIERS[t];
    const sys = opts.registro && t !== "simple" ? `${system}\n\n${CLARA_REGISTRO_RULES}` : system;
    const messages = buildClaraMessages(sys, history, t, task);
    const inTokens = estimateTokens(messages);
    const stream = await poolStreamWith(
      messages,
      Math.min(cfg.maxTokens, opts.maxTokensCap ?? cfg.maxTokens),
      {
        providers: rotateTop(providersFor(t), cfg.spread, salt++),
        models: modelsFor(t),
        tierKey: t,
        precompressed: true,
        maxAttempts: 14,
        timeoutMs: cfg.timeoutMs,
        deadlineMs: Math.min(cfg.deadlineMs, left),
      },
    );
    if (stream) {
      const provider = stream.provider.id;
      return {
        chunks: (async function* () {
          for await (const chunk of stream.chunks) {
            const clean = plainify(chunk);
            if (clean) yield clean;
          }
        })(),
        provider,
        model: stream.model,
        usage: stream.usage,
        inTokens,
      };
    }
  }

  // Reserva segura: caso nenhum provedor entregue stream antes do primeiro texto.
  const fallback = await claraComplete(system, history, opts);
  if (!fallback) return null;
  return {
    chunks: (async function* () { if (fallback.text) yield fallback.text; })(),
    provider: fallback.provider,
    model: fallback.model,
    inTokens: fallback.inTokens,
    usage: () => fallback.tokens,
  };
}

/** Tarefas de bastidor (resumo de memória): camada pedagógica, contexto único e inteiro. */
export async function claraUtility(
  system: string,
  prompt: string,
  maxTokens = 500,
): Promise<string | null> {
  const cfg = TIERS.pedagogical;
  const r = await poolCompleteWith(
    [
      { role: "system", content: system },
      { role: "user", content: prompt.slice(0, 12000) },
    ],
    maxTokens,
    {
      providers: rotateTop(providersFor("pedagogical"), cfg.spread, salt++),
      models: modelsFor("pedagogical"),
      tierKey: "pedagogical",
      precompressed: true,
      maxAttempts: 10,
      timeoutMs: cfg.timeoutMs,
      deadlineMs: cfg.deadlineMs,
      temperature: 0.3,
    },
  );
  return r?.text ?? null;
}
