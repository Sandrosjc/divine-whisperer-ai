import { afterEach, beforeEach, expect, test } from "vitest";
import {
  applyRegistro,
  errorFingerprint,
  extractRegistro,
  formatStudyContext,
  loadStudyContext,
  summarizeProgress,
} from "./memory.server";
import { looksLikeSecret, SECRET_REPLY } from "./guard";
import { buildClaraSystem, CLARA_REGISTRO_RULES } from "./persona";
import { claraComplete } from "./router.server";

const UID = "11111111-2222-3333-4444-555555555555";
const realFetch = globalThis.fetch;
type Call = { url: string; method: string; auth: string | null; body: unknown };
let calls: Call[] = [];

beforeEach(() => {
  calls = [];
  process.env["SUPABASE_URL"] = "https://exemplo.supabase.co";
  process.env["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_teste";
});
afterEach(() => {
  globalThis.fetch = realFetch;
  for (const k of ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "GEMINI_API_KEY"])
    delete process.env[k];
});
const mockSupabase = (status = 200, payload: unknown = null) => {
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const h = new Headers(init?.headers);
    calls.push({
      url: String(url),
      method: init?.method ?? "GET",
      auth: h.get("authorization"),
      body: init?.body ? JSON.parse(String(init.body)) : null,
    });
    return new Response(payload === null ? "" : JSON.stringify(payload), { status });
  }) as typeof fetch;
};

// ---------- extração do bloco invisível ----------
test("o bloco técnico é lido, validado e removido do texto visível", () => {
  const raw = `Você errou: o certo é 15.\n<clara_registro>{"eventos":[{"tipo":"exercicio","disciplina":"Matemática","assunto":"regra de três","acertou":false}],"erros":[{"disciplina":"Matemática","assunto":"regra de três","tipo_erro":"inverteu a proporção"}],"ponto":"regra de três inversa"}</clara_registro>`;
  const { clean, registro } = extractRegistro(raw);
  expect(clean).toBe("Você errou: o certo é 15.");
  expect(clean).not.toContain("clara_registro");
  expect(registro?.eventos?.[0]?.acertou).toBe(false);
  expect(registro?.erros?.[0]?.tipo_erro).toBe("inverteu a proporção");
  expect(registro?.ponto).toBe("regra de três inversa");
});

test("JSON quebrado, valores absurdos e bloco cortado não derrubam a resposta", () => {
  expect(extractRegistro("Oi!<clara_registro>{quebrado</clara_registro>")).toEqual({
    clean: "Oi!",
    registro: null,
  });
  expect(
    extractRegistro(
      'Nota.<clara_registro>{"redacao":{"c1":999,"c2":0,"c3":0,"c4":0,"c5":0}}</clara_registro>',
    ).registro,
  ).toBeNull();
  const cut = extractRegistro('Texto bom.\n<clara_registro>{"eventos":[{"tipo":"exer');
  expect(cut.clean).toBe("Texto bom.");
  expect(cut.registro).toBeNull();
  expect(
    extractRegistro('```\n<clara_registro>```json\n{"ponto":"x"}\n```</clara_registro>').registro
      ?.ponto,
  ).toBe("x");
});

test("fingerprint é estável (maiúsculas e acentos) e diferencia questões", () => {
  expect(errorFingerprint("Matemática", "Regra de três", "Quanto é 2 + 2?")).toBe(
    errorFingerprint("matematica", "regra de tres", "quanto e 2 2"),
  );
  expect(errorFingerprint("Matemática", "x", "A")).not.toBe(
    errorFingerprint("Matemática", "x", "B"),
  );
});

// ---------- gravação ----------
test("gravação usa o login do aluno e o id vem do servidor, nunca da IA", async () => {
  mockSupabase(201);
  const { registro } = extractRegistro(
    `ok<clara_registro>{"user_id":"99999999-9999-9999-9999-999999999999","ficha":{"objetivo":"concurso","banca":"Cebraspe","user_id":"hack"},"eventos":[{"tipo":"exercicio","disciplina":"Português","acertou":true}],"erros":[{"disciplina":"Português","assunto":"crase","pergunta":"Vou à escola?","tipo_erro":"regra"}],"revisoes":[{"fp":"ab12cd34","acertou":true}],"plano":"Seg: Português; Ter: Matemática"}</clara_registro>`,
  );
  await applyRegistro(registro!, { userId: UID, token: "jwt-do-aluno", message: "oi" });
  expect(calls.length).toBe(4);
  expect(calls.every((c) => c.auth === "Bearer jwt-do-aluno")).toBe(true);
  expect(JSON.stringify(calls.map((c) => c.body))).not.toContain("9999999");
  expect(JSON.stringify(calls.map((c) => c.body))).not.toContain("hack");
  const profile = calls.find((c) => c.url.includes("/study_profiles"))!;
  expect(profile.body).toMatchObject({
    user_id: UID,
    goal: "concurso",
    board: "Cebraspe",
    study_plan: "Seg: Português; Ter: Matemática",
  });
  const events = calls.find((c) => c.url.includes("/study_events"))!;
  expect(Array.isArray(events.body)).toBe(true);
  expect((events.body as { user_id: string }[])[0]?.user_id).toBe(UID);
  expect(calls.some((c) => c.url.includes("/rpc/clara_register_error"))).toBe(true);
  expect(calls.find((c) => c.url.includes("/rpc/clara_review_error"))?.body).toEqual({
    _fingerprint: "ab12cd34",
    _correct: true,
  });
});

test("redação: o texto guardado é o que o aluno escreveu, não o que a IA devolveu", async () => {
  mockSupabase(201);
  const essay = "Texto do aluno sobre o tema. ".repeat(30);
  const { registro } = extractRegistro(
    'ok<clara_registro>{"redacao":{"tema":"Educação","c1":160,"c2":160,"c3":120,"c4":140,"c5":100,"comentario":"Boa estrutura."}}</clara_registro>',
  );
  await applyRegistro(registro!, { userId: UID, token: "t", message: essay });
  const body = calls[0]!.body as Record<string, unknown>;
  expect(body["body"]).toBe(essay);
  expect(body["total"]).toBe(680);
  expect(body["user_id"]).toBe(UID);
});

test("id de usuário inválido não grava nada", async () => {
  mockSupabase(201);
  await applyRegistro({ ponto: "x" }, { userId: "nao-e-uuid", token: "t", message: "" });
  await applyRegistro({ ponto: "x" }, { userId: UID, token: "", message: "" });
  expect(calls.length).toBe(0);
});

test("se as tabelas ainda não existem, a leitura falha em silêncio", async () => {
  mockSupabase(404, { message: "relation does not exist" });
  expect(await loadStudyContext(UID, "t")).toBe("");
  expect(await loadStudyContext("nao-e-uuid", "t")).toBe("");
});

// ---------- leitura / contexto ----------
test("contexto compacto: ficha, desempenho e erros de hoje com código fp", () => {
  const ctx = formatStudyContext(
    {
      profile: {
        goal: "concurso",
        exam_name: "PF",
        role_name: "Agente",
        board: "Cebraspe",
        exam_date: "2027-03-10",
        last_point: "Regra de três inversa",
        study_plan: "Seg: Português; Ter: Matemática",
        subjects: ["Matemática", "Português"],
      },
      due: [
        {
          fingerprint: "ab12cd34",
          subject: "Matemática",
          topic: "regra de três",
          error_type: "inverteu proporção",
          times_wrong: 2,
        },
      ],
      events: [
        { subject: "Matemática", correct: true },
        { subject: "Matemática", correct: false },
        { subject: "Português", correct: true },
      ],
    },
    new Date("2027-03-01T12:00:00Z"),
  );
  expect(ctx).toContain("banca: Cebraspe");
  expect(ctx).toContain("faltam 9 dias");
  expect(ctx).toContain("Onde parou: Regra de três inversa");
  expect(ctx).toContain("Matemática 1/2");
  expect(ctx).toContain("[fp:ab12cd34]");
  expect(ctx).toContain("Plano de estudos (resumo): Seg: Português");
  expect(ctx.length).toBeLessThanOrEqual(1500);
  expect(formatStudyContext({})).toBe("");
});

test("progresso: dias seguidos contam até hoje ou até ontem", () => {
  const ev = ["2026-12-20", "2026-12-19", "2026-12-18", "2026-12-15"].map((d) => ({
    subject: "Física",
    correct: true,
    created_at: `${d}T10:00:00Z`,
  }));
  expect(summarizeProgress(ev, new Date("2026-12-20T15:00:00Z")).streakDays).toBe(3);
  expect(summarizeProgress(ev.slice(1), new Date("2026-12-20T15:00:00Z")).streakDays).toBe(2);
  expect(summarizeProgress(ev, new Date("2026-12-20T15:00:00Z")).subjects[0]).toEqual({
    subject: "Física",
    total: 4,
    correct: 4,
  });
});

// ---------- chave colada no chat ----------
test("chaves coladas no chat são detectadas; texto normal não", () => {
  expect(looksLikeSecret("minha chave é AIzaSyA1234567890abcdefghijklmnopqrstuvw")).toBe(true);
  expect(looksLikeSecret("gsk_" + "a".repeat(40))).toBe(true);
  expect(looksLikeSecret("sk-or-v1-" + "a1".repeat(20))).toBe(true);
  expect(
    looksLikeSecret(
      "Qual a diferença entre sk e ck na ortografia? A chave do problema é a lógica.",
    ),
  ).toBe(false);
  expect(SECRET_REPLY).toContain("não enviei nem guardei");
});

// ---------- persona e roteador ----------
test("o prompt do aluno traz a memória de estudo e o registro só fora da camada rápida", async () => {
  expect(buildClaraSystem({ name: "Ana", study: "Ficha: objetivo: enem." })).toContain(
    "Ficha: objetivo: enem.",
  );
  process.env["GEMINI_API_KEY"] = "gemini-test-key-0001";
  const systems: string[] = [];
  globalThis.fetch = (async (_u: string, init?: RequestInit) => {
    const b = JSON.parse(String(init?.body)) as { messages: { role: string; content: string }[] };
    systems.push(b.messages[0]!.content);
    return new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] }), {
      status: 200,
    });
  }) as typeof fetch;
  await claraComplete("SYS", [{ role: "user", content: "o que é crase?" }], { registro: true });
  await claraComplete("SYS", [{ role: "user", content: "oi" }], { registro: true });
  expect(systems[0]).toContain(CLARA_REGISTRO_RULES.slice(0, 40));
  expect(systems[1]).not.toContain("REGISTRO INVISÍVEL");
});

// ---------- orçamento diário ----------
import {
  BUDGET_REPLY,
  budgetState,
  getUsage,
  loadUsageSummary,
  messageCap,
  recordUsage,
  tokenLimit,
} from "./budget.server";

test("limites generosos por padrão e ajustáveis por variável", () => {
  expect(tokenLimit("student", {})).toBe(400000);
  expect(tokenLimit("pro_trial", {})).toBe(150000);
  expect(tokenLimit("pro_trial", { CLARA_DAILY_TOKENS_TRIAL: "90000" })).toBe(90000);
  expect(tokenLimit("trial", {})).toBe(60000);
  expect(tokenLimit("student", { CLARA_DAILY_TOKENS: "250000" })).toBe(250000);
  expect(tokenLimit("student", { CLARA_DAILY_TOKENS: "lixo" })).toBe(400000);
  expect(messageCap(70, {})).toBe(150);
  expect(messageCap(500, {})).toBe(500); // nunca reduz um limite maior que já existe
});

test("estados do orçamento: ok, economia a partir de 85% e esgotado", () => {
  expect(budgetState(100000, 400000)).toEqual({ pct: 25, level: "ok" });
  expect(budgetState(340000, 400000).level).toBe("economy");
  expect(budgetState(399999, 400000).level).toBe("economy");
  expect(budgetState(400000, 400000)).toEqual({ pct: 100, level: "exceeded" });
  expect(BUDGET_REPLY.toLowerCase()).not.toMatch(/\berro\b|429|\bapi\b|\btokens?\b/);
});

test("consumo: lê, soma com o login do aluno e nunca quebra se o banco falhar", async () => {
  mockSupabase(200, [{ tokens: 1234, messages: 5 }]);
  expect(await getUsage("jwt-a")).toEqual({ tokens: 1234, messages: 5 });
  await recordUsage("jwt-a", 2500.4);
  const add = calls.find((c) => c.url.includes("/rpc/clara_usage_add"))!;
  expect(add.auth).toBe("Bearer jwt-a");
  expect(add.body).toEqual({ _tokens: 2500, _messages: 1 });
  mockSupabase(404, { message: "function does not exist" });
  expect(await getUsage("jwt-a")).toBeNull(); // falha aberta: não bloqueia o aluno
  await expect(recordUsage("jwt-a", 10)).resolves.toBeUndefined();
});

test("resumo do uso para a tela de progresso usa o plano do aluno", async () => {
  globalThis.fetch = (async (url: string) => {
    const u = String(url);
    const body = u.includes("/profiles")
      ? [{ plan: "student" }]
      : [{ tokens: 340000, messages: 90 }];
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
  const s = await loadUsageSummary(UID, "jwt");
  expect(s).toMatchObject({
    tokensUsed: 340000,
    tokenLimit: 400000,
    percent: 85,
    level: "economy",
    messagesToday: 90,
  });
});

// ---------- amostra gratuita única ----------
import { FREE_ENDED_REPLY, freeMessages, getLifetimeUsage } from "./budget.server";

test("amostra gratuita: 10 respostas no total por padrão, ajustável, lida da vida inteira do aluno", async () => {
  expect(freeMessages({})).toBe(10);
  expect(freeMessages({ CLARA_FREE_MESSAGES: "6" })).toBe(6);
  mockSupabase(200, [{ tokens: "20000", messages: "4" }]); // bigint chega como texto
  expect(await getLifetimeUsage("jwt")).toEqual({ tokens: 20000, messages: 4 });
  expect(calls[0]!.url).toContain("/rpc/clara_usage_total");
  mockSupabase(404, {});
  expect(await getLifetimeUsage("jwt")).toBeNull(); // falha aberta
  expect(FREE_ENDED_REPLY).toContain("Planos");
  expect(FREE_ENDED_REPLY.toLowerCase()).not.toMatch(
    /\bgr[aá]tis\b.*acabou|\bapenas hoje\b|\búltima chance\b/,
  );
});

test("a amostra entra no prompt com as respostas restantes e sem pressão", () => {
  const s = buildClaraSystem({ name: "Ana", sample: { remaining: 3 } });
  expect(s).toContain("AMOSTRA GRATUITA");
  expect(s).toContain("restantes na amostra, contando esta: 3");
  expect(s).toContain("Nunca pressione");
  expect(buildClaraSystem({ name: "Ana" })).not.toContain("AMOSTRA GRATUITA");
});
