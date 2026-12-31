import { describe, expect, it } from "vitest";
import { buildCalcContext, safeEvalExpression, tryCompoundInterest, tryPercentCalculation, trySimpleInterest } from "./calc";

describe("safeEvalExpression", () => {
  it("respeita precedência e parênteses", () => {
    expect(safeEvalExpression("2 + 3 * 4")).toBe(14);
    expect(safeEvalExpression("(2 + 3) * 4")).toBe(20);
  });
  it("aceita potência e vírgula decimal", () => {
    expect(safeEvalExpression("2 ^ 3")).toBe(8);
    expect(safeEvalExpression("10,5 * 2")).toBe(21);
  });
  it("rejeita divisão por zero e entrada maliciosa", () => {
    expect(safeEvalExpression("1 / 0")).toBeNull();
    expect(safeEvalExpression("process.exit(1)")).toBeNull();
  });
});
describe("calculadoras", () => {
  it("calcula porcentagens", () => {
    expect(tryPercentCalculation("15% de 200")?.value).toBe(30);
    expect(tryPercentCalculation("desconto de 20% sobre 500")?.value).toBe(400);
    expect(tryPercentCalculation("aumento de 10% sobre 1000")?.value).toBe(1100);
  });
  it("calcula juros compostos", () => {
    expect(tryCompoundInterest("juros compostos: capital R$ 1.000 a 2% ao mês por 12 meses")?.amount).toBeCloseTo(1268.24, 2);
  });
  it("calcula juros simples", () => {
    expect(trySimpleInterest("juros simples: capital R$ 1.000 a 2% ao mês por 12 meses")?.amount).toBe(1240);
  });
  it("só injeta contexto quando há cálculo", () => {
    expect(buildCalcContext("quem descobriu o Brasil?")).toBe("");
    expect(buildCalcContext("quanto é 2 + 3 * 4")).toContain("CÁLCULO VERIFICADO PELO SERVIDOR");
  });
});
