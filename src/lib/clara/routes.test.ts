/**
 * Teste de ponta a ponta das duas rotas reais (/api/chat e /api/public/guest-chat),
 * com o Supabase e as IAs simulados. Prova que cota, orçamento, amostra gratuita, memória,
 * camada local, proteção de chave e resposta amigável funcionam JUNTOS.
 */
import { afterEach, beforeEach, expect, test, vi } from "vitest";

vi.mock("@/integrations/supabase/client.server", () => {
  const chain: unknown = new Proxy(function () {}, {
    get: (_t, prop) =>
      prop === "then"
        ? (res: (v: unknown) => void) => res({ data: null, count: 0, error: null })
        : chain,
    apply: () => chain,
  });
  return { supabaseAdmin: chain };
});

const UID = "11111111-2222-3333-4444-555555555555";
type Call = { url: string; method: string; body: unknown; auth: string | null };
type Cfg = {
  plan?: string;
  usageToday?: number;
  lifetimeMessages?: number;
  lastMessage?: string;
  aiText?: string;
  aiStatus?: number;
};
let calls: Call[] = [];
let aiBodies: {
  model: string;
  max_tokens: number;
  messages: { role: string; content: string }[];
}[] = [];
const realFetch = globalThis.fetch;

function backend(cfg: Cfg = {}) {
  const guestCounts = new Map<string, number>();
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    calls.push({ url, method, body, auth: new Headers(init?.headers).get("authorization") });
    const ok = (v: unknown, status = 200) =>
      new Response(v === null ? "" : JSON.stringify(v), { status });
    if (url.includes("googleapis.com")) {
      aiBodies.push(body);
      if ((cfg.aiStatus ?? 200) !== 200)
        return new Response("down", { status: cfg.aiStatus ?? 500 });
      return ok({
        choices: [{ message: { content: cfg.aiText ?? "Vamos estudar, passo a passo." } }],
        usage: { total_tokens: 1500 },
      });
    }
    if (url.includes("/auth/v1/user")) return ok({ id: UID, email: "aluno@teste.com" });
    if (url.includes("/rpc/consume_guest_message")) {
      const b = body as { _fp: string; _limit: number };
      guestCounts.set(b._fp, (guestCounts.get(b._fp) ?? 0) + 1);
      const n = guestCounts.get(b._fp) ?? 0;
      return ok(n > b._limit ? -1 : n);
    }
    if (url.includes("/rpc/consume_chat_message"))
      return ok([{ allowed: true, used: 1, plan: cfg.plan ?? "student" }]);
    if (url.includes("/rpc/clara_usage_today"))
      return ok([{ tokens: cfg.usageToday ?? 0, messages: 0 }]);
    if (url.includes("/rpc/clara_usage_total"))
      return ok([{ tokens: 0, messages: cfg.lifetimeMessages ?? 0 }]);
    if (url.includes("/rpc/clara_usage_add")) return ok([{ tokens: 1, messages: 1 }]);
    if (url.includes("/rest/v1/profiles?")) {
      const plan = cfg.plan ?? "student";
      return ok(
        url.includes("select=plan")
          ? [{ plan }]
          : [
              {
                id: UID,
                plan,
                onboarded: true,
                full_name: "Ana Souza",
                memory_summary: null,
                age: null,
                trial_ends_at: null,
              },
            ],
      );
    }
    if (url.includes("/rest/v1/chat_messages?") && method === "GET")
      return ok([{ role: "user", content: cfg.lastMessage ?? "oi" }]);
    if (url.includes("/rest/v1/")) return method === "GET" ? ok([]) : ok(null, 201);
    return new Response("", { status: 404 }); // internet externa (Wikipedia etc.): sem dados
  }) as typeof fetch;
}

type Handler = (ctx: { request: Request }) => Promise<Response>;
async function handlerOf(mod: "chat" | "guest"): Promise<Handler> {
  const route =
    mod === "chat"
      ? (await import("@/routes/api/chat")).Route
      : (await import("@/routes/api/public/guest-chat")).Route;
  return (route as unknown as { options: { server: { handlers: { POST: Handler } } } }).options
    .server.handlers.POST;
}
const chatReq = (message: string) =>
  new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { authorization: "Bearer jwt-aluno", "content-type": "application/json" },
    body: JSON.stringify({ message, language: "pt-BR" }),
  });
const guestReq = (texts: string[]) =>
  new Request("http://localhost/api/public/guest-chat", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": "9.9.9.9",
      "user-agent": "teste",
    },
    body: JSON.stringify({
      lang: "pt",
      messages: texts.flatMap((t, i) => [
        { role: "user", content: t },
        ...(i < texts.length - 1 ? [{ role: "assistant", content: "ok" }] : []),
      ]),
    }),
  });
const usedRpc = (name: string) => calls.some((c) => c.url.includes(`/rpc/${name}`));

beforeEach(() => {
  vi.resetModules();
  calls = [];
  aiBodies = [];
  process.env["SUPABASE_URL"] = "https://exemplo.supabase.co";
  process.env["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_teste";
  process.env["GEMINI_API_KEY"] = "gemini-chave-de-teste-0001";
});
afterEach(() => {
  globalThis.fetch = realFetch;
  for (const k of ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "GEMINI_API_KEY"])
    delete process.env[k];
});

// ===================== /api/chat (aluno logado) =====================
test("aluno pago: resposta limpa, registro gravado com o login dele e consumo somado", async () => {
  backend({
    plan: "student",
    lastMessage: "Quero estudar para a PF, banca Cebraspe",
    aiText:
      'Ótimo, vamos montar seu plano!\n<clara_registro>{"ficha":{"objetivo":"concurso","banca":"Cebraspe"},"ponto":"início do plano"}</clara_registro>',
  });
  const res = await (
    await handlerOf("chat")
  )({ request: chatReq("Quero estudar para a PF, banca Cebraspe") });
  const text = await res.text();
  expect(res.status).toBe(200);
  expect(text).toBe("Ótimo, vamos montar seu plano!");
  expect(text).not.toContain("clara_registro");
  expect(res.headers.get("X-Chequetto-Remaining")).not.toBeNull();
  const profile = calls.find(
    (c) => c.url.includes("/rest/v1/study_profiles") && c.method === "POST",
  );
  expect(profile?.body).toMatchObject({
    user_id: UID,
    goal: "concurso",
    board: "Cebraspe",
    last_point: "início do plano",
  });
  expect(profile?.auth).toBe("Bearer jwt-aluno");
  expect(calls.find((c) => c.url.includes("/rpc/clara_usage_add"))?.body).toEqual({
    _tokens: 1500,
    _messages: 1,
  });
  const saved = calls.find((c) => c.url.includes("/rest/v1/chat_messages") && c.method === "POST");
  expect(JSON.stringify(saved?.body)).not.toContain("clara_registro"); // o histórico guarda só o texto limpo
  expect(aiBodies[0]?.messages[0]?.content).toContain("Professora Clara");
  expect(aiBodies[0]?.messages[0]?.content).toContain("REGISTRO INVISÍVEL");
});

test("orçamento do dia esgotado: mensagem amigável, sem gastar cota, sem IA", async () => {
  backend({ plan: "student", usageToday: 400000 });
  const res = await (await handlerOf("chat"))({ request: chatReq("Me explique crase") });
  expect(res.status).toBe(200);
  expect(await res.text()).toContain("limite de estudo de hoje");
  expect(res.headers.get("X-Clara-Budget")).toBe("exceeded");
  expect(usedRpc("consume_chat_message")).toBe(false);
  expect(aiBodies.length).toBe(0);
});

test("modo economia aos 85%: a camada avançada não é usada", async () => {
  backend({ plan: "student", usageToday: 350000, lastMessage: "Resolva: 3x + 5 = 20" });
  await (
    await handlerOf("chat")
  )({ request: chatReq("Resolva: 3x + 5 = 20") });
  expect(aiBodies.length).toBeGreaterThan(0);
  expect(aiBodies[0]?.model).toBe("gemini-2.5-flash"); // pedagógica; a avançada começaria em gemini-2.5-pro
});

test("sem economia, o mesmo cálculo vai para a camada avançada", async () => {
  backend({ plan: "student", usageToday: 1000, lastMessage: "Resolva: 3x + 5 = 20" });
  await (
    await handlerOf("chat")
  )({ request: chatReq("Resolva: 3x + 5 = 20") });
  expect(aiBodies[0]?.model).toBe("gemini-2.5-pro");
});

test("aluno trial com 10 mensagens vitalícias ainda recebe resposta dentro da cota diária", async () => {
  backend({ plan: "trial", lifetimeMessages: 10, lastMessage: "Me explique crase" });
  const res = await (await handlerOf("chat"))({ request: chatReq("Me explique crase") });
  const text = await res.text();
  expect(res.status).toBe(200);
  expect(text.length).toBeGreaterThan(0);
  expect(aiBodies.length).toBeGreaterThan(0);
  expect(aiBodies[0]?.messages[0]?.content).toContain("Professora Clara");
  expect(usedRpc("consume_chat_message")).toBe(true);
});

test("aluno trial: prompt real mantém a identidade da Clara sem regra de amostra vitalícia", async () => {
  backend({ plan: "trial", lifetimeMessages: 7, lastMessage: "Quero passar no ENEM" });
  const res = await (await handlerOf("chat"))({ request: chatReq("Quero passar no ENEM") });
  expect(res.status).toBe(200);
  expect(aiBodies.length).toBeGreaterThan(0);
  const sys = aiBodies[0]?.messages[0]?.content ?? "";
  expect(sys).toContain("Professora Clara");
  expect(sys).not.toContain("AMOSTRA GRATUITA");
  expect(aiBodies[0]?.max_tokens).toBeGreaterThan(0);
});

test("pergunta sobre o app é respondida localmente, sem IA e sem registrar consumo", async () => {
  backend({ plan: "student", lastMessage: "Como funciona o simulado expresso?" });
  const res = await (
    await handlerOf("chat")
  )({ request: chatReq("Como funciona o simulado expresso?") });
  expect(await res.text()).toContain("gabarito");
  expect(aiBodies.length).toBe(0);
  expect(usedRpc("clara_usage_add")).toBe(false);
});

test("chave secreta colada: barrada antes de qualquer gravação", async () => {
  backend({ plan: "student" });
  const res = await (
    await handlerOf("chat")
  )({ request: chatReq("minha chave é AIzaSyA1234567890abcdefghijklmnopqrstuvw") });
  expect(await res.text()).toContain("não enviei nem guardei");
  expect(usedRpc("consume_chat_message")).toBe(false);
  expect(calls.filter((c) => c.url.includes("/rest/v1/")).length).toBe(0);
  expect(aiBodies.length).toBe(0);
});

test("todas as IAs fora do ar: resposta amigável (sem erro técnico) e nada é gravado como resposta", async () => {
  backend({ plan: "student", aiStatus: 500, lastMessage: "Me explique crase" });
  const res = await (await handlerOf("chat"))({ request: chatReq("Me explique crase") });
  const text = await res.text();
  expect(res.status).toBe(200);
  expect(text).toContain("em cerca de um minuto");
  expect(text.toLowerCase()).not.toMatch(/\berro\b|\b500\b|\bapi\b/);
  expect(res.headers.get("X-Clara-Layer")).toBe("busy");
  expect(calls.some((c) => c.url.includes("/rest/v1/chat_messages") && c.method === "POST")).toBe(
    false,
  );
});

test("banco do orçamento fora do ar: o aluno NÃO é bloqueado (falha aberta)", async () => {
  backend({ plan: "student", lastMessage: "Me explique crase" });
  const base = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) =>
    String(input).includes("/rpc/clara_usage_")
      ? new Response('{"message":"missing"}', { status: 404 })
      : base(input, init)) as typeof fetch;
  const res = await (await handlerOf("chat"))({ request: chatReq("Me explique crase") });
  expect((await res.text()).length).toBeGreaterThan(5);
  expect(res.status).toBe(200);
  expect(aiBodies.length).toBeGreaterThan(0);
});

// ===================== /api/public/guest-chat (visitante) =====================
test("visitante: as 15 mensagens seguem a etapa atual e a 15ª convida a assinar", async () => {
  backend();
  const post = await handlerOf("guest");
  const falas = Array.from({ length: 16 }, (_, i) => `Mensagem de teste ${i + 1}`);
  const metas: { remaining: number; limitReached: boolean; text: string }[] = [];
  for (let i = 1; i <= 15; i++) {
    const res = await post({ request: guestReq(falas.slice(0, i)) });
    expect(res.status).toBe(200);
    metas.push((await res.json()) as { remaining: number; limitReached: boolean; text: string });
  }
  const sys = aiBodies.map((b) => b.messages[0]?.content ?? "");
  expect(sys[0]).toContain("Mensagem 1 de 15");
  expect(sys[1]).toContain("Mensagem 2 de 15");
  expect(sys[2]).toContain("Mensagem 3 de 15");
  // A função guestPacing atual mantém a etapa de prática nas mensagens intermediárias.
  for (let i = 3; i <= 12; i++) expect(sys[i]).toContain("Mensagem 3 de 15");
  expect(sys[13]).toContain("Mensagem 14 de 15");
  expect(sys[14]).toContain("Mensagem 15 de 15");
  expect(sys[14]).toContain("menu Planos");
  expect(metas.map((m) => m.remaining)).toEqual(Array.from({ length: 15 }, (_, i) => 14 - i));
  expect(metas.map((m) => m.limitReached)).toEqual([
    ...Array(14).fill(false),
    true,
  ]);
  expect(aiBodies.every((b) => b.max_tokens <= 600)).toBe(true);
  expect(aiBodies.every((b) => b.model !== "gemini-2.5-pro")).toBe(true); // visitante nunca usa a camada avançada
  const decimaSexta = await post({ request: guestReq(falas) });
  expect(decimaSexta.status).toBe(402);
});

test("visitante: perguntar sobre planos/como funciona NÃO gasta uma das 5 mensagens", async () => {
  backend();
  const res = await (await handlerOf("guest"))({ request: guestReq(["Como assinar a Clara?"]) });
  const j = (await res.json()) as { engine: string; text: string; limitReached: boolean };
  expect(j.engine).toBe("local");
  expect(j.text).toContain("menu Planos");
  expect(j.limitReached).toBe(false);
  expect(usedRpc("consume_guest_message")).toBe(false);
  expect(aiBodies.length).toBe(0);
});

test("visitante: chave colada é barrada e não gasta mensagem", async () => {
  backend();
  const res = await (await handlerOf("guest"))({ request: guestReq(["gsk_" + "a".repeat(40)]) });
  const j = (await res.json()) as { engine: string; remaining: number };
  expect(j.engine).toBe("guard");
  expect(j.remaining).toBe(15);
  expect(usedRpc("consume_guest_message")).toBe(false);
});

test("visitante: trocar o cookie a cada pedido NÃO dá mensagens novas (trava por IP)", async () => {
  process.env["CLARA_GUEST_IP_LIMIT"] = "6";
  backend();
  const post = await handlerOf("guest");
  const statuses: number[] = [];
  for (let i = 0; i < 9; i++) {
    const req = new Request("http://localhost/api/public/guest-chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "8.8.4.4",
        "user-agent": "bot",
        cookie: `chq_vid=cookie-novo-${i}`,
      },
      body: JSON.stringify({ lang: "pt", messages: [{ role: "user", content: "Quero estudar" }] }),
    });
    statuses.push((await post({ request: req })).status);
  }
  delete process.env["CLARA_GUEST_IP_LIMIT"];
  expect(statuses.slice(0, 6)).toEqual([200, 200, 200, 200, 200, 200]);
  expect(statuses.slice(6)).toEqual([402, 402, 402]);
  expect(aiBodies.length).toBe(6); // a IA não foi chamada para os pedidos barrados
});

test("visitante: o bloco técnico de registro nunca chega ao texto", async () => {
  backend({
    aiText: 'Olá! Qual prova você quer conquistar?<clara_registro>{"ponto":"x"}</clara_registro>',
  });
  const res = await (await handlerOf("guest"))({ request: guestReq(["Oi"]) });
  expect(((await res.json()) as { text: string }).text).toBe(
    "Olá! Qual prova você quer conquistar?",
  );
});
