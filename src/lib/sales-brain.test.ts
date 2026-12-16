import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  buildSalesSystemPrompt,
  salesMemory,
  splitSalesHistory,
  type SalesConfig,
  type SalesMsg,
} from "@/lib/sales-brain";

const EMPTY_CFG: SalesConfig = { signupUrl: "", videoUrl: "", discountAuthorization: "" };

describe("cérebro vendedor", () => {
  it("traz a tabela oficial de preços sem alterações", () => {
    const prompt = buildSalesSystemPrompt({ config: EMPTY_CFG });
    for (const price of [
      "R$ 58,00",
      "R$ 165,00",
      "R$ 588,00",
      "R$ 79,00",
      "R$ 225,00",
      "R$ 790,00",
      "R$ 199,00",
      "R$ 567,00",
      "R$ 1.990,00",
      "R$ 349,00",
      "R$ 999,00",
      "R$ 3.490,00",
      "R$ 198,00",
    ]) {
      expect(prompt).toContain(price);
    }
  });

  it("troca todas as variáveis e marca as vazias como (vazio)", () => {
    const prompt = buildSalesSystemPrompt({ config: EMPTY_CFG });
    expect(prompt).not.toMatch(/\{\{[A-Z_]+\}\}/);
    expect(prompt).toContain("Link de assinatura: (vazio)");
    expect(prompt).toContain("Autorização de desconto: (vazio)");
  });

  it("usa os valores configurados quando existem", () => {
    const prompt = buildSalesSystemPrompt({
      config: {
        signupUrl: "https://exemplo.com/assinar",
        videoUrl: "https://exemplo.com/v",
        discountAuthorization: "Autorizado pela equipe",
      },
    });
    expect(prompt).toContain("Link de assinatura: https://exemplo.com/assinar");
    expect(prompt).toContain("Link do vídeo: https://exemplo.com/v");
    expect(prompt).toContain("Autorização de desconto: Autorizado pela equipe");
  });

  it("mantém as regras gerais da plataforma (crise, pessoas, tecnologia)", () => {
    const prompt = buildSalesSystemPrompt({ config: EMPTY_CFG });
    expect(prompt).toContain("CVV 188");
    expect(prompt).toContain("SAMU 192");
    expect(prompt).toContain("peça o nome completo");
    expect(prompt).toContain("nunca diga que é GPT");
  });

  it("não carrega a persona dos demais chats", () => {
    const prompt = buildSalesSystemPrompt({ config: EMPTY_CFG });
    expect(prompt).not.toContain("Samuel");
    expect(prompt).not.toContain("Márcia");
  });
});

describe("histórico do chat vendedor", () => {
  const msgs = (n: number): SalesMsg[] =>
    Array.from({ length: n }, (_, i) => ({
      role: i % 2 === 0 ? "user" : "assistant",
      content: `mensagem ${i}`,
    }));

  it("separa as 6 mais recentes e começa sempre por user", () => {
    const { recent, older } = splitSalesHistory(msgs(11)); // user,assistant,...,user (índices 0..10)
    expect(recent).toHaveLength(5); // a janela de 6 começava em "assistant" e foi ajustada
    expect(recent[0]?.role).toBe("user");
    expect(older).toHaveLength(5);
  });

  it("guarda o que o visitante contou nas mensagens antigas", () => {
    const memory = salesMemory([
      { role: "user", content: "Tenho uma padaria em Cachoeiro" },
      { role: "assistant", content: "resposta que não deve entrar" },
      { role: "user", content: "Perco clientes na fila   da manhã" },
    ]);
    expect(memory).toContain("Tenho uma padaria em Cachoeiro");
    expect(memory).toContain("Perco clientes na fila da manhã");
    expect(memory).not.toContain("não deve entrar");
  });

  it("não acrescenta memória quando não há mensagens antigas", () => {
    expect(buildSalesSystemPrompt({ config: EMPTY_CFG, older: [] })).toBe(
      buildSalesSystemPrompt({ config: EMPTY_CFG }),
    );
  });
});

describe("rota /api/public/sales-chat", () => {
  const poolComplete = vi.fn();
  const completeText = vi.fn();

  beforeEach(() => {
    vi.resetModules();
    poolComplete.mockReset();
    completeText.mockReset();
    vi.doMock("@/lib/provider-pool.server", () => ({ poolComplete, providerReport: () => [] }));
    vi.doMock("@/lib/ai.server", () => ({ completeText }));
  });

  async function post(body: unknown, ip = "1.1.1.1") {
    const { Route } = await import("@/routes/api/public/sales-chat");
    type Handler = (ctx: { request: Request }) => Promise<Response>;
    const handler = (Route as unknown as { options: { server: { handlers: { POST: Handler } } } })
      .options.server.handlers.POST;
    const request = new Request("http://localhost/api/public/sales-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
      body: JSON.stringify(body),
    });
    return handler({ request });
  }

  it("responde com o cérebro vendedor como instrução de sistema", async () => {
    poolComplete.mockResolvedValue({ text: "Fala! Qual é o seu negócio?", provider: "gemini" });
    const res = await post({ messages: [{ role: "user", content: "Quanto custa?" }] });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ text: "Fala! Qual é o seu negócio?" });
    const sent = poolComplete.mock.calls[0]?.[0] as { role: string; content: string }[];
    expect(sent[0]?.role).toBe("system");
    expect(sent[0]?.content).toContain("R$ 198,00");
    expect(sent.at(-1)).toEqual({ role: "user", content: "Quanto custa?" });
  });

  it("leva para o modelo só as 6 últimas mensagens e guarda o resto como memória", async () => {
    poolComplete.mockResolvedValue({ text: "ok", provider: "groq" });
    const messages = Array.from({ length: 13 }, (_, i) => ({
      role: i % 2 === 0 ? ("user" as const) : ("assistant" as const),
      content: i === 0 ? "Sou dono de uma pizzaria" : `msg ${i}`,
    }));
    const res = await post({ messages }, "2.2.2.2");
    expect(res.status).toBe(200);
    const sent = poolComplete.mock.calls[0]?.[0] as { role: string; content: string }[];
    expect(sent[0]?.content).toContain("Sou dono de uma pizzaria");
    expect(sent.filter((m) => m.role !== "system").length).toBeLessThanOrEqual(6);
    expect(sent[1]?.role).toBe("user");
  });

  it("recusa corpo inválido e conversa que não termina em mensagem do visitante", async () => {
    expect((await post({ nada: true }, "3.3.3.3")).status).toBe(400);
    expect(
      (await post({ messages: [{ role: "assistant", content: "oi" }] }, "3.3.3.3")).status,
    ).toBe(400);
    expect(poolComplete).not.toHaveBeenCalled();
  });

  it("limita mensagens por minuto", async () => {
    poolComplete.mockResolvedValue({ text: "ok", provider: "groq" });
    let last = 200;
    for (let i = 0; i < 31; i++) {
      last = (await post({ messages: [{ role: "user", content: "oi" }] }, "4.4.4.4")).status;
    }
    expect(last).toBe(429);
  });

  it("sem nenhuma IA disponível, manda o visitante para o WhatsApp sem expor erro técnico", async () => {
    poolComplete.mockResolvedValue(null);
    completeText.mockRejectedValue(new Error("sem ia"));
    const res = await post({ messages: [{ role: "user", content: "oi" }] }, "5.5.5.5");
    expect(res.status).toBe(503);
    const body = (await res.json()) as { message: string };
    expect(body.message).toContain("https://wa.me/5528999038527");
    expect(body.message).not.toMatch(/gemini|groq|mistral|openrouter|erro \d+/i);
  });
});

