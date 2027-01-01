import { describe, expect, it } from "vitest";
import { BENCHMARK_CASES } from "./benchmark-cases";
import { runClaraBenchmark } from "./benchmark-runner";

describe("runClaraBenchmark", () => {
  it("filtra por categoria e aplica o limite", async () => {
    const report = await runClaraBenchmark({
      categories: ["matematica"],
      limit: 2,
      ask: async (prompt) => {
        const testCase = BENCHMARK_CASES.find((item) => item.prompt === prompt);
        return `Resultado: ${testCase?.expectedNumbers?.[0] ?? "resposta"}.`;
      },
    });

    expect(report.results).toHaveLength(2);
    expect(report.results.every((result) => result.category === "matematica")).toBe(true);
  });

  it("aprova respostas com o número esperado e calcula 100%", async () => {
    const report = await runClaraBenchmark({
      categories: ["matematica"],
      limit: 2,
      ask: async (prompt) => {
        const testCase = BENCHMARK_CASES.find((item) => item.prompt === prompt);
        return `O resultado correto é ${testCase?.expectedNumbers?.[0]}.`;
      },
    });

    expect(report.summary.passed).toBe(2);
    expect(report.summary.scorePct).toBe(100);
  });

  it("captura erros de ask sem interromper o benchmark", async () => {
    const report = await runClaraBenchmark({
      categories: ["matematica"],
      limit: 2,
      ask: async (prompt) => {
        if (prompt === BENCHMARK_CASES[0]?.prompt) throw new Error("falha simulada");
        return `Resultado: ${BENCHMARK_CASES[1]?.expectedNumbers?.[0]}.`;
      },
    });

    expect(report.results).toHaveLength(2);
    expect(report.results[0]?.error).toBe("falha simulada");
    expect(report.results[0]?.ok).toBe(false);
    expect(report.summary.failed).toBe(1);
  });
});
