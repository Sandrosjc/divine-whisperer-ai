import { describe, expect, it } from "vitest";
import type { BenchmarkCase, BenchmarkCategory } from "./benchmark-cases";
import type { BenchmarkScoreResult } from "./benchmark-score";
import { scoreBenchmarkCase, summarizeBenchmark } from "./benchmark-score";

const makeCase = (
  id: string,
  category: BenchmarkCategory,
  expectedNumbers?: string[],
): BenchmarkCase => ({
  id,
  category,
  prompt: "Caso de teste",
  criteria: "Verificar a resposta",
  ...(expectedNumbers ? { expectedNumbers } : {}),
});

describe("scoreBenchmarkCase", () => {
  it("aprova caso de matemática com número esperado correto", () => {
    const result = scoreBenchmarkCase(makeCase("math-ok", "matematica", ["120"]), "O resultado é 120.");
    expect(result.ok).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("reprova caso de matemática com número esperado errado", () => {
    const result = scoreBenchmarkCase(makeCase("math-fail", "matematica", ["120"]), "O resultado é 100.");
    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: "calc_mismatch" }),
    ]));
  });

  it("reprova pesquisa sem link nem aviso de limitação", () => {
    const result = scoreBenchmarkCase(makeCase("search-fail", "pesquisa"), "A informação atual é esta.", true);
    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: "missing_source" }),
    ]));
  });
});

describe("summarizeBenchmark", () => {
  it("calcula totais, percentual e resumo das seis categorias", () => {
    const results = [
      { id: "m1", category: "matematica", ok: true, issues: [] },
      { id: "m2", category: "matematica", ok: false, issues: [{ code: "calc_mismatch", message: "Divergência" }] },
      { id: "l1", category: "logica", ok: true, issues: [] },
      { id: "p1", category: "pesquisa", ok: false, issues: [{ code: "missing_source", message: "Fonte ausente" }] },
    ] satisfies BenchmarkScoreResult[];

    expect(summarizeBenchmark([...results])).toEqual({
      total: 4,
      passed: 2,
      failed: 2,
      scorePct: 50,
      byCategory: {
        matematica: { total: 2, passed: 1, scorePct: 50 },
        logica: { total: 1, passed: 1, scorePct: 100 },
        ciencia: { total: 0, passed: 0, scorePct: 0 },
        interpretacao: { total: 0, passed: 0, scorePct: 0 },
        pesquisa: { total: 1, passed: 0, scorePct: 0 },
        problemas_reais: { total: 0, passed: 0, scorePct: 0 },
      },
    });
  });
});
