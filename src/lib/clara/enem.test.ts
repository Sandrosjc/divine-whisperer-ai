import { afterEach, describe, expect, it, vi } from "vitest";
import { detectEnemQuestionRequest, fetchEnemQuestion, formatEnemContext, formatEnemQuestionForStudent, getEnemApiBaseUrl } from "./enem.server";

const exam = {
  year: 2020,
  title: "ENEM 2020",
  disciplines: [{ label: "Matemática", value: "matematica" }],
  languages: [{ label: "Inglês", value: "ingles" }],
};
const rawQuestion = {
  title: "Uma questão de matemática",
  context: "Considere os dados apresentados no gráfico.",
  alternatives: ["A", "B", "C", "D", "E"].map((letter) => ({ letter, text: "Alternativa " + letter, file: "ignored" })),
  correctAlternative: "C",
  discipline: "matematica",
  language: "português",
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.resetModules();
});

describe("ENEM integration", () => {
  it("detects ENEM requests and extracts year and area", () => {
    expect(detectEnemQuestionRequest("Quero uma questão do ENEM de 2021 de Matemática")).toEqual({ year: 2021, discipline: "matematica" });
    expect(detectEnemQuestionRequest("Faça um simulado do Enem de Ciências Humanas")).toEqual({ discipline: "ciencias-humanas" });
    expect(detectEnemQuestionRequest("Explique fotossíntese")).toBeNull();
    expect(detectEnemQuestionRequest("Me passe uma questão de matemática", "Meu objetivo é estudar para o ENEM.")).toEqual({ discipline: "matematica" });
    expect(detectEnemQuestionRequest("Me passe uma questão de matemática", "Estou estudando para concurso público.")).toBeNull();
    expect(detectEnemQuestionRequest("Vamos treinar pelo método Pareto")).toEqual({ discipline: "ciencias-natureza", pareto: true });
    expect(detectEnemQuestionRequest("Quero praticar 80/20 em humanas")).toEqual({ discipline: "ciencias-humanas", pareto: true });
    expect(detectEnemQuestionRequest("Explique o que é Pareto")).toBeNull();
  });

  it("uses the safe fallback for an absent or invalid base URL", () => {
    vi.stubEnv("ENEM_API_BASE_URL", "not a url");
    expect(getEnemApiBaseUrl()).toBe("https://api.enem.dev");
    vi.stubEnv("ENEM_API_BASE_URL", "https://api.enem.dev/v1");
    expect(getEnemApiBaseUrl()).toBe("https://api.enem.dev");
    vi.stubEnv("ENEM_API_BASE_URL", "https://enem.example///");
    expect(getEnemApiBaseUrl()).toBe("https://enem.example");
  });

  it("sanitizes official questions and selects the requested year", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify([exam]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ questions: [rawQuestion] }), { status: 200 })));
    const question = await fetchEnemQuestion({ year: 2020, discipline: "matematica" });
    expect(question).toEqual({
      statement: "Uma questão de matemática",
      baseText: "Considere os dados apresentados no gráfico.",
      alternatives: { A: "Alternativa A", B: "Alternativa B", C: "Alternativa C", D: "Alternativa D", E: "Alternativa E" },
      answer: "C",
      discipline: "matematica",
      year: 2020,
      language: "português",
    });
  });


  it("skips questions from other disciplines in the API batch", async () => {
    const scienceExam = {
      ...exam,
      disciplines: [
        { label: "Linguagens", value: "linguagens" },
        { label: "Ciências da Natureza", value: "ciencias-natureza" },
      ],
    };
    const languagesQuestion = { ...rawQuestion, title: "Questão de linguagens", discipline: "linguagens" };
    const scienceQuestion = { ...rawQuestion, title: "Questão de natureza", discipline: "ciencias-natureza" };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify([scienceExam]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ questions: [languagesQuestion, scienceQuestion] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const { fetchEnemQuestion: fetchQuestion } = await import("./enem.server");
    const question = await fetchQuestion({ discipline: "ciencias-natureza" });

    expect(question?.statement).toBe("Questão de natureza");
    expect(question?.discipline).toBe("ciencias-natureza");
    const requestedUrl = new URL(String(fetchMock.mock.calls[1]?.[0]));
    expect(requestedUrl.searchParams.get("offset")).toBe("90");
    expect(requestedUrl.searchParams.get("limit")).toBe("10");
  });

  it("returns null on request timeout", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }),
    ));
    const pending = fetchEnemQuestion();
    await vi.advanceTimersByTimeAsync(6000);
    await expect(pending).resolves.toBeNull();
  });

  it("returns null when the API fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network error")));
    await expect(fetchEnemQuestion()).resolves.toBeNull();
  });

  it("formats the science discipline in Portuguese in Pareto and area labels", () => {
    const formatted = formatEnemQuestionForStudent({
      statement: "Enunciado",
      baseText: "Texto-base",
      alternatives: { A: "a", B: "b", C: "c", D: "d", E: "e" },
      answer: "D",
      discipline: "ciencias-natureza",
      year: 2022,
      language: "português",
    }, { pareto: true });

    expect(formatted).toContain("Treino Pareto 80/20: começando por Ciências da Natureza");
    expect(formatted).toContain("Área: Ciências da Natureza");
    expect(formatted).not.toContain("ciencias-natureza");
  });

  it("formats a private context with the answer withheld from the student", () => {
    const context = formatEnemContext({
      statement: "Enunciado",
      baseText: "Texto-base",
      alternatives: { A: "a", B: "b", C: "c", D: "d", E: "e" },
      answer: "D",
      discipline: "matematica",
      year: 2022,
      language: "português",
    });
    expect(context).toContain("Gabarito oficial (USO INTERNO, NÃO REVELAR): D");
    expect(context).toContain("Apresente UMA questão oficial por vez");
    expect(context).toContain("Texto-base: Texto-base");
  });
});
