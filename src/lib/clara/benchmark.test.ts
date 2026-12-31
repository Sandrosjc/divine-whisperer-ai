import { describe, expect, it } from "vitest";
import { BENCHMARK_CASES, BENCHMARK_COUNTS } from "./benchmark-cases";
import { needsWebSearch } from "./search-trigger";
import { buildCalcContext } from "./calc";

describe("bateria de benchmark da Clara", () => {
  it("contém exatamente 100 casos e as contagens definidas", () => {
    expect(BENCHMARK_CASES).toHaveLength(100);
    const counts = Object.fromEntries(Object.keys(BENCHMARK_COUNTS).map((category) => [category, BENCHMARK_CASES.filter((c) => c.category === category).length]));
    expect(counts).toEqual(BENCHMARK_COUNTS);
  });
  it("usa IDs únicos e prompts e critérios preenchidos", () => {
    expect(new Set(BENCHMARK_CASES.map((c) => c.id)).size).toBe(100);
    for (const c of BENCHMARK_CASES) {
      expect(c.prompt.trim(), c.id).not.toBe("");
      expect(c.criteria.trim(), c.id).not.toBe("");
    }
  });
  it("aciona pesquisa em todos os casos marcados", () => {
    for (const c of BENCHMARK_CASES.filter((item) => item.mustRequireSearch)) {
      expect(needsWebSearch(c.prompt), c.id).toBe(true);
    }
  });
  it("gera contexto de cálculo em pelo menos dez casos matemáticos", () => {
    const cases = BENCHMARK_CASES.filter((c) => c.category === "matematica" && c.mustRequireCalc);
    expect(cases.length).toBeGreaterThanOrEqual(10);
    expect(cases.filter((c) => buildCalcContext(c.prompt).includes("CÁLCULO VERIFICADO PELO SERVIDOR")).length).toBeGreaterThanOrEqual(10);
  });
  it("inclui o caso obrigatório do produtor com 1.000 m²", () => {
    expect(BENCHMARK_CASES.some((c) => c.category === "problemas_reais" && c.prompt.includes("1.000 m²"))).toBe(true);
  });
});
