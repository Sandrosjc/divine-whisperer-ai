import { describe, expect, it } from "vitest";
import { buildScenarioChecklist, needsScenarioAnalysis } from "./scenarios";

describe("análise estruturada de cenários", () => {
  it("identifica cenário produtivo com área, pouco capital, água e sol", () => {
    const message = "Tenho 1.000 m², pouco dinheiro, água e bastante sol. Qual atividade pode dar lucro?";
    expect(needsScenarioAnalysis(message)).toBe(true);
    const checklist = buildScenarioChecklist(message).toLowerCase();
    for (const term of [
      "investimento inicial",
      "produtividade",
      "demanda local",
      "preço de venda",
      "mão de obra",
      "transporte",
      "energia/água",
      "embalagens",
      "perdas",
      "impostos",
    ]) expect(checklist).toContain(term);
  });

  it("ignora pergunta curta de gramática", () => {
    const message = "Qual a diferença entre mas e mais?";
    expect(needsScenarioAnalysis(message)).toBe(false);
    expect(buildScenarioChecklist(message)).toBe("");
  });

  it("ignora treino rápido pelo método Pareto", () => {
    const message = "Quero treinar pelo método Pareto agora";
    expect(needsScenarioAnalysis(message)).toBe(false);
    expect(buildScenarioChecklist(message)).toBe("");
  });
});
