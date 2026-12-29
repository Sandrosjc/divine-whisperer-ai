import { describe, expect, it } from "vitest";
import { buildParetoInstructions, rankAreasByGap, rankCompetenciasByGap } from "@/lib/clara/pareto";

describe("motor Pareto da Clara", () => {
  it("classifica as cinco competências pela lacuna até 200 e põe C5 primeiro", () => {
    const ranked = rankCompetenciasByGap();
    expect(ranked).toHaveLength(5);
    expect(ranked[0]?.codigo).toBe("C5");
    for (const item of ranked) {
      expect(item.gapAte200).toBe(+(200 - item.media).toFixed(2));
    }
  });

  it("classifica as quatro áreas da menor média para a maior", () => {
    const ranked = rankAreasByGap();
    expect(ranked).toHaveLength(4);
    expect(ranked.map((item) => item.media)).toEqual(
      [...ranked.map((item) => item.media)].sort((a, b) => a - b),
    );
  });

  it("instrui a priorizar competências reais sem prometer aprovação", () => {
    for (const focus of ["redacao", "geral"] as const) {
      const instructions = buildParetoInstructions(focus);
      expect(instructions).toContain("C5");
      expect(instructions).toContain("C3");
      expect(instructions.toLowerCase()).not.toContain("promete aprovação");
      expect(instructions.toLowerCase()).not.toContain("garante aprovação");
    }
  });
});
