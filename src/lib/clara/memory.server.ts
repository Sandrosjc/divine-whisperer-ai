/**
 * Memória individual da Clara.
 * - Tudo é gravado e lido com o login (JWT) do próprio aluno: a segurança por linha do Supabase impede
 *   qualquer acesso aos dados de outro aluno. O id do aluno vem do token validado no servidor, nunca do navegador
 *   nem do texto que a IA devolve.
 * - A IA registra o que aconteceu num bloco técnico no fim da resposta (<clara_registro>); ele é validado, gravado
 *   e REMOVIDO antes de o aluno ver o texto ou de ele ir para o histórico.
 * - Se as tabelas ainda não existirem (SQL não rodado), tudo falha em silêncio e o chat continua funcionando.
 */
import { z } from "zod";
import { insertRow, rpc, selectRows, upsertRow } from "@/server/supabase-rest";

// ---------- Registro vindo da IA (validado) ----------
const str = (max: number) => z.string().trim().max(max);
const RegistroSchema = z.object({
  ficha: z
    .object({
      objetivo: z.enum(["concurso", "enem"]).optional(),
      concurso: str(120).optional(),
      orgao: str(120).optional(),
      cargo: str(120).optional(),
      banca: str(60).optional(),
      data_prova: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
      nivel: str(60).optional(),
      minutos_dia: z.number().int().min(0).max(1440).optional(),
      disciplinas: z.array(str(60)).max(30).optional(),
    })
    .optional(),
  eventos: z
    .array(
      z.object({
        tipo: z.enum(["exercicio", "simulado", "aula", "diagnostico"]),
        disciplina: str(60).optional(),
        assunto: str(120).optional(),
        acertou: z.boolean().optional(),
      }),
    )
    .max(20)
    .optional(),
  erros: z
    .array(
      z.object({
        disciplina: str(60).min(1),
        assunto: str(120).optional(),
        pergunta: str(2000).optional(),
        resposta_aluno: str(1000).optional(),
        gabarito: str(1000).optional(),
        explicacao: str(1500).optional(),
        tipo_erro: str(200).optional(),
      }),
    )
    .max(10)
    .optional(),
  revisoes: z
    .array(z.object({ fp: str(16).min(1), acertou: z.boolean() }))
    .max(10)
    .optional(),
  redacao: z
    .object({
      tema: str(300).optional(),
      c1: z.number().int().min(0).max(200),
      c2: z.number().int().min(0).max(200),
      c3: z.number().int().min(0).max(200),
      c4: z.number().int().min(0).max(200),
      c5: z.number().int().min(0).max(200),
      comentario: str(2000).optional(),
    })
    .optional(),
  ponto: str(300).optional(),
  plano: str(4000).optional(),
});
export type Registro = z.infer<typeof RegistroSchema>;

const BLOCK = /<clara_registro>([\s\S]*?)<\/clara_registro>/gi;
const OPEN_TAIL = /<clara_registro>[\s\S]*$/i;

/** Separa o texto visível do(s) bloco(s) técnico(s). Bloco inválido é descartado sem derrubar a resposta. */
export function extractRegistro(raw: string): { clean: string; registro: Registro | null } {
  const merged: Registro = {};
  let found = false;
  for (const m of raw.matchAll(BLOCK)) {
    const json = (m[1] ?? "")
      .replace(/^\s*```(?:json)?/i, "")
      .replace(/```\s*$/, "")
      .trim();
    try {
      const parsed = RegistroSchema.safeParse(JSON.parse(json));
      if (!parsed.success) continue;
      const r = parsed.data;
      found = true;
      if (r.ficha) merged.ficha = { ...merged.ficha, ...r.ficha };
      if (r.eventos) merged.eventos = [...(merged.eventos ?? []), ...r.eventos].slice(0, 20);
      if (r.erros) merged.erros = [...(merged.erros ?? []), ...r.erros].slice(0, 10);
      if (r.revisoes) merged.revisoes = [...(merged.revisoes ?? []), ...r.revisoes].slice(0, 10);
      if (r.redacao) merged.redacao = r.redacao;
      if (r.ponto) merged.ponto = r.ponto;
      if (r.plano) merged.plano = r.plano;
    } catch {
      /* JSON quebrado: ignora o bloco */
    }
  }
  const clean = raw
    .replace(BLOCK, "")
    .replace(OPEN_TAIL, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { clean, registro: found ? merged : null };
}

/** Identificador curto e estável de um erro (mesma questão errada de novo = mesmo código). */
export function errorFingerprint(
  subject: string,
  topic: string | undefined,
  question: string | undefined,
): string {
  const base = `${subject}|${topic ?? ""}|${question ?? ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .slice(0, 240);
  let h = 0x811c9dc5;
  for (let i = 0; i < base.length; i++) {
    h ^= base.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const nul = (v: string | undefined) => (v && v.length ? v : null);

/** Grava o registro com o login do aluno. Cada gravação é independente: uma falha não impede as outras. */
export async function applyRegistro(
  reg: Registro,
  ctx: { userId: string; token: string; message: string },
): Promise<void> {
  if (!UUID.test(ctx.userId) || !ctx.token) return;
  const { userId, token } = ctx;
  const jobs: Promise<unknown>[] = [];

  const profile: Record<string, unknown> = {};
  const f = reg.ficha;
  if (f) {
    if (f.objetivo) profile["goal"] = f.objetivo;
    if (f.concurso) profile["exam_name"] = f.concurso;
    if (f.orgao) profile["organ"] = f.orgao;
    if (f.cargo) profile["role_name"] = f.cargo;
    if (f.banca) profile["board"] = f.banca;
    if (f.data_prova) profile["exam_date"] = f.data_prova;
    if (f.nivel) profile["level"] = f.nivel;
    if (f.minutos_dia !== undefined) profile["daily_minutes"] = f.minutos_dia;
    if (f.disciplinas?.length) profile["subjects"] = f.disciplinas;
  }
  if (reg.ponto) profile["last_point"] = reg.ponto;
  if (reg.plano) profile["study_plan"] = reg.plano;
  if (Object.keys(profile).length)
    jobs.push(upsertRow("study_profiles", { user_id: userId, ...profile }, token));

  if (reg.eventos?.length) {
    const rows = reg.eventos.map((e) => ({
      user_id: userId,
      kind: e.tipo,
      subject: nul(e.disciplina),
      topic: nul(e.assunto),
      correct: e.acertou ?? null,
    }));
    // O PostgREST aceita uma lista de linhas no mesmo POST; o helper só tipa uma linha.
    jobs.push(insertRow("study_events", rows as unknown as Record<string, unknown>, token));
  }
  for (const e of reg.erros ?? []) {
    jobs.push(
      rpc(
        "clara_register_error",
        {
          _subject: e.disciplina,
          _topic: nul(e.assunto),
          _question: nul(e.pergunta),
          _student_answer: nul(e.resposta_aluno),
          _correct_answer: nul(e.gabarito),
          _explanation: nul(e.explicacao),
          _error_type: nul(e.tipo_erro),
          _fingerprint: errorFingerprint(e.disciplina, e.assunto, e.pergunta),
        },
        token,
      ),
    );
  }
  for (const r of reg.revisoes ?? [])
    jobs.push(rpc("clara_review_error", { _fingerprint: r.fp, _correct: r.acertou }, token));
  if (reg.redacao) {
    const r = reg.redacao;
    // O texto da redação vem da mensagem do aluno (não da IA): economiza tokens e guarda exatamente o que ele escreveu.
    const body = ctx.message.length >= 300 ? ctx.message.slice(0, 12000) : null;
    jobs.push(
      insertRow(
        "essays",
        {
          user_id: userId,
          theme: nul(r.tema),
          body,
          c1: r.c1,
          c2: r.c2,
          c3: r.c3,
          c4: r.c4,
          c5: r.c5,
          total: r.c1 + r.c2 + r.c3 + r.c4 + r.c5,
          feedback: nul(r.comentario),
        },
        token,
      ),
    );
  }

  const results = await Promise.allSettled(jobs);
  const failed = results.filter((r) => r.status === "rejected").length;
  if (failed) console.error("[clara-memory] gravações que falharam:", failed, "de", results.length);
}

// ---------- Leitura: contexto compacto para a IA ----------
type ProfileRow = {
  goal?: string | null;
  exam_name?: string | null;
  organ?: string | null;
  role_name?: string | null;
  board?: string | null;
  exam_date?: string | null;
  level?: string | null;
  daily_minutes?: number | null;
  subjects?: string[] | null;
  last_point?: string | null;
  study_plan?: string | null;
};
type DueRow = {
  fingerprint: string;
  subject: string;
  topic?: string | null;
  error_type?: string | null;
  times_wrong: number;
};
type EventRow = { subject?: string | null; correct?: boolean | null };

const DAY = 86400000;
/** Dias de calendário até a prova, no fuso de São Paulo (hoje conta como 0). */
function daysUntil(date: string, now: Date): number {
  const today = now.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  return Math.max(0, Math.round((Date.parse(date) - Date.parse(today)) / DAY));
}

/** Transforma os dados do aluno em poucas linhas (limite de tamanho fixo para não custar token). */
export function formatStudyContext(
  d: {
    profile?: ProfileRow | undefined;
    due?: DueRow[] | undefined;
    events?: EventRow[] | undefined;
  },
  now: Date = new Date(),
): string {
  const lines: string[] = [];
  const p = d.profile;
  if (p) {
    const parts = [
      p.goal ? `objetivo: ${p.goal}` : "",
      [p.exam_name, p.organ, p.role_name].filter(Boolean).join(" / "),
      p.board ? `banca: ${p.board}` : "",
      p.exam_date ? `prova em ${p.exam_date} (faltam ${daysUntil(p.exam_date, now)} dias)` : "",
      p.level ? `nível: ${p.level}` : "",
      p.daily_minutes ? `${p.daily_minutes} min/dia` : "",
      p.subjects?.length ? `disciplinas: ${p.subjects.join(", ")}` : "",
    ].filter(Boolean);
    if (parts.length) lines.push(`Ficha: ${parts.join("; ")}.`);
    if (p.last_point) lines.push(`Onde parou: ${p.last_point}`);
    if (p.study_plan) lines.push(`Plano de estudos (resumo): ${p.study_plan.slice(0, 300)}`);
  }
  const by = new Map<string, { t: number; c: number }>();
  for (const e of d.events ?? []) {
    if (e.correct === null || e.correct === undefined) continue;
    const k = (e.subject ?? "Geral").trim() || "Geral";
    const s = by.get(k) ?? { t: 0, c: 0 };
    s.t++;
    if (e.correct) s.c++;
    by.set(k, s);
  }
  const perf = [...by.entries()]
    .sort((a, b) => b[1].t - a[1].t)
    .slice(0, 5)
    .map(([k, s]) => `${k} ${s.c}/${s.t}`);
  if (perf.length) lines.push(`Desempenho recente (acertos/questões): ${perf.join("; ")}.`);
  if (d.due?.length) {
    lines.push(
      "Erros para revisar hoje (proponha uma revisão curta; ao corrigir, registre em revisoes pelo código fp):",
    );
    for (const e of d.due.slice(0, 5))
      lines.push(
        `- [fp:${e.fingerprint}] ${e.subject}${e.topic ? ` — ${e.topic}` : ""}${e.error_type ? ` (${e.error_type})` : ""}, errou ${e.times_wrong}x`,
      );
  }
  return lines.join("\n").slice(0, 1500);
}

/** Busca o que a Clara precisa saber do aluno agora. Nunca lança erro: sem dados, devolve vazio. */
export async function loadStudyContext(userId: string, token: string): Promise<string> {
  if (!UUID.test(userId) || !token) return "";
  const today = new Date().toISOString().slice(0, 10);
  const safe = async <T>(q: string): Promise<T | undefined> => {
    try {
      return await selectRows<T>(q, token);
    } catch {
      return undefined; // tabela ainda não criada, rede, etc.
    }
  };
  const [prof, due, events] = await Promise.all([
    safe<ProfileRow[]>(
      `study_profiles?user_id=eq.${userId}&select=goal,exam_name,organ,role_name,board,exam_date,level,daily_minutes,subjects,last_point,study_plan&limit=1`,
    ),
    safe<DueRow[]>(
      `error_notebook?user_id=eq.${userId}&status=eq.aberto&next_review=lte.${today}&select=fingerprint,subject,topic,error_type,times_wrong&order=next_review.asc&limit=5`,
    ),
    safe<EventRow[]>(
      `study_events?user_id=eq.${userId}&select=subject,correct&order=created_at.desc&limit=200`,
    ),
  ]);
  return formatStudyContext({ profile: prof?.[0], due, events });
}

// ---------- Leitura: painel "Meu progresso" ----------
export type Progress = {
  profile: ProfileRow | null;
  subjects: { subject: string; total: number; correct: number }[];
  streakDays: number;
  dueCount: number;
  errors: {
    id: string;
    subject: string;
    topic: string | null;
    error_type: string | null;
    times_wrong: number;
    next_review: string;
    status: string;
  }[];
  essays: {
    created_at: string;
    feedback: string | null;
    theme: string | null;
    total: number | null;
    c1: number | null;
    c2: number | null;
    c3: number | null;
    c4: number | null;
    c5: number | null;
  }[];
};

export function summarizeProgress(
  events: { subject?: string | null; correct?: boolean | null; created_at: string }[],
  now: Date = new Date(),
) {
  const by = new Map<string, { total: number; correct: number }>();
  const days = new Set<string>();
  for (const e of events) {
    days.add(e.created_at.slice(0, 10));
    if (e.correct === null || e.correct === undefined) continue;
    const k = (e.subject ?? "Geral").trim() || "Geral";
    const s = by.get(k) ?? { total: 0, correct: 0 };
    s.total++;
    if (e.correct) s.correct++;
    by.set(k, s);
  }
  // Dias seguidos até hoje (ou até ontem, se hoje ainda não estudou).
  let streak = 0;
  const cur = new Date(now.toISOString().slice(0, 10) + "T00:00:00Z");
  if (!days.has(cur.toISOString().slice(0, 10))) cur.setUTCDate(cur.getUTCDate() - 1);
  while (days.has(cur.toISOString().slice(0, 10))) {
    streak++;
    cur.setUTCDate(cur.getUTCDate() - 1);
  }
  return {
    subjects: [...by.entries()]
      .map(([subject, s]) => ({ subject, ...s }))
      .sort((a, b) => b.total - a.total),
    streakDays: streak,
  };
}

export async function loadProgress(userId: string, token: string): Promise<Progress> {
  if (!UUID.test(userId)) throw new Error("invalid user");
  const today = new Date().toISOString().slice(0, 10);
  const safe = async <T>(q: string, fallback: T): Promise<T> => {
    try {
      return await selectRows<T>(q, token);
    } catch {
      return fallback;
    }
  };
  const [prof, events, errors, essays] = await Promise.all([
    safe<ProfileRow[]>(
      `study_profiles?user_id=eq.${userId}&select=goal,exam_name,organ,role_name,board,exam_date,level,daily_minutes,subjects,last_point,study_plan&limit=1`,
      [],
    ),
    safe<{ subject: string | null; correct: boolean | null; created_at: string }[]>(
      `study_events?user_id=eq.${userId}&select=subject,correct,created_at&order=created_at.desc&limit=1000`,
      [],
    ),
    safe<Progress["errors"]>(
      `error_notebook?user_id=eq.${userId}&select=id,subject,topic,error_type,times_wrong,next_review,status&order=next_review.asc&limit=100`,
      [],
    ),
    safe<Progress["essays"]>(
      `essays?user_id=eq.${userId}&select=created_at,theme,total,c1,c2,c3,c4,c5,feedback&order=created_at.desc&limit=10`,
      [],
    ),
  ]);
  const { subjects, streakDays } = summarizeProgress(events);
  return {
    profile: prof[0] ?? null,
    subjects,
    streakDays,
    dueCount: errors.filter((e) => e.status === "aberto" && e.next_review <= today).length,
    errors,
    essays,
  };
}

/** "Apagar meu histórico de estudos": só apaga o que é do próprio aluno (a função do banco usa o login dele). */
export async function deleteMyStudyData(token: string): Promise<void> {
  await rpc("clara_delete_my_study_data", {}, token);
}
