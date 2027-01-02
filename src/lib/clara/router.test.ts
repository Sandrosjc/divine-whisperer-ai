import { afterEach, expect, test } from "vitest";
import {
  buildClaraMessages,
  claraComplete,
  claraStream,
  classify,
  modelsFor,
  plainify,
  providersFor,
  rotateTop,
  type Turn,
} from "./router.server";
import { buildClaraSystem, isClaraPlan } from "./persona";

const u = (content: string): Turn => ({ role: "user", content });
const a = (content: string): Turn => ({ role: "assistant", content });

test("conversa social curta fica na camada rápida", () => {
  expect(classify([u("Bom dia!")])).toEqual({ tier: "simple", task: "conversa" });
  expect(classify([u("obrigada")]).tier).toBe("simple");
});

test("dúvida de conteúdo nunca cai na camada rápida", () => {
  expect(classify([u("o que é crase?")]).tier).toBe("pedagogical");
  expect(classify([u("ok")]).tier).toBe("pedagogical");
  expect(classify([u("sim")]).tier).toBe("pedagogical");
});

test("cálculo, legislação, redação e edital longo vão para a camada avançada", () => {
  expect(classify([u("Resolva: 3x + 5 = 20")]).tier).toBe("advanced");
  expect(classify([u("O que diz o art. 37 da Constituição?")]).task).toBe("legislacao");
  expect(classify([u("Segue minha redação sobre o tema. " + "texto ".repeat(150))])).toEqual({
    tier: "advanced",
    task: "redacao",
  });
  expect(classify([u("Meu edital: conteúdo programático " + "x".repeat(600))]).task).toBe("edital");
});

test("resposta curta a um exercício vira correção e herda a dificuldade do exercício", () => {
  expect(classify([a("Questão 1: quanto é 2 + 2 = ? a) 3 b) 4"), u("b")])).toEqual({
    tier: "advanced",
    task: "correcao",
  });
  expect(
    classify([a("Qual a classe gramatical de 'rapidamente'? a) verbo b) advérbio"), u("b")]),
  ).toEqual({ tier: "pedagogical", task: "correcao" });
});

test("a última fala do aluno (redação) vai inteira; histórico antigo vira resumo; começa por user; uma só mensagem de sistema", () => {
  const essay = "palavra ".repeat(1200); // ~9600 caracteres
  const hist: Turn[] = [];
  for (let i = 0; i < 12; i++)
    hist.push(i % 2 === 0 ? u(`pergunta ${i}`) : a(`resposta ${i} ` + "z".repeat(900)));
  hist.push(u(essay));
  const out = buildClaraMessages("SISTEMA", hist, "advanced", "redacao");
  expect(out.filter((m) => m.role === "system")).toHaveLength(1);
  expect(out[1]?.role).toBe("user");
  expect(out.at(-1)?.content.length).toBeGreaterThan(9000);
  expect(out[0]?.content).toContain("Antes nesta conversa");
  expect(out.length).toBeLessThanOrEqual(1 + 8);
});

test("camada rápida usa pouquíssimo contexto", () => {
  const hist: Turn[] = Array.from({ length: 10 }, (_, i) =>
    i % 2 === 0 ? u(`p${i}`) : a(`r${i}`),
  );
  hist.push(u("oi"));
  expect(buildClaraMessages("S", hist, "simple").length).toBeLessThanOrEqual(1 + 2);
});

test("provedores: só os quatro por padrão; Grok só com permissão; ordem configurável", () => {
  expect(providersFor("pedagogical", {})).toEqual(["groq", "gemini", "mistral", "openrouter"]);
  expect(providersFor("pedagogical", { CLARA_ALLOW_GROK: "1" })).toContain("grok");
  expect(providersFor("simple", { CLARA_ORDER_SIMPLE: "mistral,grok" })).toEqual([
    "mistral",
    "gemini",
    "groq",
    "openrouter",
  ]);
  expect(
    modelsFor("advanced", { CLARA_GEMINI_ADVANCED_MODELS: "meu-modelo, outro" })["gemini"],
  ).toEqual(["meu-modelo", "outro"]);
});

test("rotateTop alterna entre as duas primeiras IAs e mantém o resto", () => {
  const o = ["gemini", "mistral", "groq", "openrouter"];
  expect(rotateTop(o, 2, 0)).toEqual(["gemini", "mistral", "groq", "openrouter"]);
  expect(rotateTop(o, 2, 1)).toEqual(["mistral", "gemini", "groq", "openrouter"]);
});

test("plainify tira marcas de markdown", () => {
  expect(plainify("## Título\n**importante** e __isto__ e *aquilo*")).toBe(
    "Título\nimportante e isto e aquilo",
  );
});

test("persona: planos da Clara e prompt do aluno", () => {
  expect(isClaraPlan("student")).toBe(true);
  expect(isClaraPlan("pro_trial")).toBe(true);
  expect(isClaraPlan("recipes_plus")).toBe(false);
  const s = buildClaraSystem(
    { name: "Maria da Silva", memory: "Objetivo: ENEM" },
    new Date("2026-12-19T12:00:00Z"),
  );
  expect(s).toContain("Professora Clara");
  expect(s).toContain("19/12/2026");
  expect(s).toContain("Maria");
  expect(s).toContain("Objetivo: ENEM");
});

// ---- Chamada completa com provedores simulados ----
const KEYS = [
  "GEMINI_API_KEY",
  "MISTRAL_API_KEY",
  "GROQ_API_KEY",
  "OPENROUTER_API_KEY",
  "GROK_API_KEY",
];
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  for (const k of KEYS) delete process.env[k];
});
const ok = (t: string) =>
  new Response(
    JSON.stringify({ choices: [{ message: { content: t } }], usage: { total_tokens: 10 } }),
    { status: 200 },
  );

test("cálculo usa modelo forte do 1º provedor; modelo inexistente (404) cai para o próximo modelo da lista", async () => {
  process.env["GEMINI_API_KEY"] = "gemini-test-key-0001";
  process.env["GROQ_API_KEY"] = "groq-test-key-00001";
  process.env["GROK_API_KEY"] = "grok-test-key-00001";
  const seen: { url: string; model: string }[] = [];
  globalThis.fetch = (async (url: string, init?: { body?: string }) => {
    const model = JSON.parse(init?.body ?? "{}").model as string;
    seen.push({ url: String(url), model });
    if (model === "openai/gpt-oss-120b") return new Response("model not found", { status: 404 });
    return ok("**Resposta:** x = 5");
  }) as typeof fetch;
  const r = await claraComplete("SYS", [u("Resolva: 3x + 5 = 20")]);
  expect(r?.tier).toBe("advanced");
  expect(r?.text).toBe("Resposta: x = 5");
  expect(seen.some((s) => s.model === "openai/gpt-oss-120b")).toBe(true);
  expect(r?.model).toBe("llama-3.3-70b-versatile");
  expect(seen.every((s) => !s.url.includes("x.ai"))).toBe(true); // Grok fora por padrão
});

test("falha total da camada avançada desce para a pedagógica em vez de deixar o aluno sem resposta", async () => {
  process.env["MISTRAL_API_KEY"] = "mistral-test-key-001";
  const models: string[] = [];
  globalThis.fetch = (async (_u: string, init?: { body?: string }) => {
    const model = JSON.parse(init?.body ?? "{}").model as string;
    models.push(model);
    // modelos da camada avançada "não existem"; o pedagógico responde
    if (["mistral-large-latest"].includes(model))
      return new Response("model unknown", { status: 404 });
    return ok("Vamos lá, passo a passo.");
  }) as typeof fetch;
  const r = await claraComplete("SYS", [u("Calcule 12 + 30 = ?")]);
  expect(r?.text).toContain("passo a passo");
  expect(models[0]).toBe("mistral-large-latest");
});

test("visitante: nunca passa da camada pedagógica e respeita o teto de tokens", async () => {
  process.env["GROQ_API_KEY"] = "groq-test-key-00002";
  let sent: { max_tokens: number; model: string } | null = null;
  globalThis.fetch = (async (_u: string, init?: { body?: string }) => {
    sent = JSON.parse(init?.body ?? "{}");
    return ok("ok");
  }) as typeof fetch;
  const r = await claraComplete("SYS", [u("Resolva 2 + 2 = 4?")], {
    maxTier: "pedagogical",
    maxTokensCap: 500,
  });
  expect(r?.tier).toBe("pedagogical");
  expect((sent as unknown as { max_tokens: number }).max_tokens).toBe(500);
});

test("sem nenhuma chave, devolve null (o chamador usa a reserva)", async () => {
  expect(await claraComplete("SYS", [u("oi")])).toBeNull();
});

// ---- Camada zero e resposta amigável ----
import { busyReply, localAnswer, studyTip } from "./knowledge";

test("camada zero responde perguntas sobre o app sem IA", () => {
  expect(localAnswer("Como funciona o simulado expresso?")).toContain("gabarito");
  expect(localAnswer("como funciona o modo concurso?")).toContain("banca");
  expect(localAnswer("a nota que você dá na redação é oficial do INEP?")).toContain("estimativa");
  expect(localAnswer("você é humana ou é uma IA?")).toContain("Professora Clara");
  expect(localAnswer("vocês garantem aprovação?")).toContain("Ninguém pode prometer");
  expect(localAnswer("acabou minha cota de mensagens de hoje, e agora?")).toContain(
    "página de planos",
  );
  expect(localAnswer("Como assinar a Clara?")).toContain("menu Planos");
  expect(localAnswer("quanto custa a assinatura?")).toContain("menu Planos");
});

test("camada zero NÃO sequestra perguntas de estudo nem textos longos", () => {
  const estudo = [
    "o que é crase?",
    "Resolva este simulado de matemática: 2 + 2 = ?",
    "b",
    "modo " + "x".repeat(200),
    "como organizar o edital da PF?",
    "Como montar um plano de estudos para a PF?",
    "Como resolver um simulado de matemática?",
    "O que é modo subjuntivo? Cai em concurso?",
    "Qual o limite de horas de trabalho por dia na CLT?",
    "Qual o valor da causa para o juizado especial?",
    "Quanto vale cada competência da nota da redação do ENEM?",
    "Qual a nota da redação do INEP em 2023?",
    "A prova garante aprovação do candidato?",
    "Quantas mensagens por dia posso enviar no WhatsApp, segundo o Marco Civil?",
  ];
  for (const q of estudo) expect(localAnswer(q), q).toBeNull();
});

test("resposta amigável quando as IAs estão no limite não tem erro técnico", () => {
  const t = busyReply(new Date("2026-12-19T12:00:00Z"));
  expect(t).toContain("minuto");
  expect(t).toContain(studyTip(new Date("2026-12-19T12:00:00Z").getTime() / 86400000));
  expect(t.toLowerCase()).not.toMatch(/erro|429|503|api/);
});

// ---- Funil do visitante ----
import { guestPacing } from "./persona";
import { looksLikeSecret } from "./guard";

test("funil do visitante: cada mensagem tem a sua etapa e a última convida a assinar sem preço nem pressão", () => {
  expect(guestPacing(1)).toContain("Mensagem 1 de 15");
  expect(guestPacing(2)).toContain("micro-aula");
  expect(guestPacing(3)).toContain("UM exercício");
  expect(guestPacing(4)).toContain("restam duas mensagens");
  const last = guestPacing(5);
  expect(last).toContain("Mensagem 15 de 15");
  expect(last).toContain("menu Planos");
  expect(last).toContain("sem pressão");
  for (let i = 1; i <= 5; i++) expect(guestPacing(i)).toContain("nunca cite preços");
  expect(guestPacing(9)).toContain("Mensagem 15 de 15"); // nunca passa da última etapa
});

test("detector de chave não confunde palavras com hífen (sk-) nem texto comum", () => {
  expect(
    looksLikeSecret("Leia: risk-assessment-and-management-framework-for-public-sector-planning"),
  ).toBe(false);
  expect(
    looksLikeSecret("task-based-learning-approach-for-concurso-students-and-teachers-today"),
  ).toBe(false);
  expect(looksLikeSecret("minha chave sk-" + "a1B2".repeat(10))).toBe(true);
  expect(
    looksLikeSecret(
      "eyJhbGciOiJIUzI1NiIsInR5cCI6.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI.SflKxwRJSMeKKF2QT4fw",
    ),
  ).toBe(true);
});


test("claraStream entrega vários chunks do SSE", async () => {
  process.env["GROQ_API_KEY"] = "groq-stream-test-key";
  globalThis.fetch = (async (_url: string, init?: { body?: string }) => {
    const body = JSON.parse(init?.body ?? "{}");
    expect(body.stream).toBe(true);
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"Olá "}}]}\\n\\n'));
        controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"mundo!"}}]}\\n\\n'));
        controller.enqueue(encoder.encode("data: [DONE]\\n\\n"));
        controller.close();
      },
    });
    return new Response(stream, { status: 200 });
  }) as typeof fetch;
  const result = await claraStream("SYS", [u("Explique crase")]);
  expect(result?.provider).toBe("groq");
  const chunks: string[] = [];
  for await (const chunk of result!.chunks) chunks.push(chunk);
  expect(chunks.join("")).toBe("Olá mundo!");
});

test("claraStream faz fallback completo quando nenhum stream entrega o primeiro chunk", async () => {
  process.env["GROQ_API_KEY"] = "groq-stream-fallback-key";
  globalThis.fetch = (async (_url: string, init?: { body?: string }) => {
    const body = JSON.parse(init?.body ?? "{}");
    if (body.stream) return new Response("data: [DONE]\\n\\n", { status: 200 });
    return ok("Resposta de reserva.");
  }) as typeof fetch;
  const result = await claraStream("SYS", [u("Explique crase")]);
  const chunks: string[] = [];
  for await (const chunk of result!.chunks) chunks.push(chunk);
  expect(chunks.join("")).toBe("Resposta de reserva.");
});

test("claraStream respeita o teto de tokens do visitante", async () => {
  process.env["GROQ_API_KEY"] = "groq-stream-visitor-key";
  let sent = 0;
  globalThis.fetch = (async (_url: string, init?: { body?: string }) => {
    sent = JSON.parse(init?.body ?? "{}").max_tokens;
    const encoder = new TextEncoder();
    return new Response(new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"ok"}}]}\\n\\n'));
        controller.enqueue(encoder.encode("data: [DONE]\\n\\n"));
        controller.close();
      },
    }), { status: 200 });
  }) as typeof fetch;
  const result = await claraStream("SYS", [u("Resolva 2 + 2 = 4?")], {
    maxTier: "pedagogical",
    maxTokensCap: 500,
  });
  expect(sent).toBe(500);
  expect(result?.inTokens).toBeGreaterThan(0);
});
