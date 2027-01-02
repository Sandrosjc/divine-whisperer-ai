import { describe, expect, it } from "vitest";
import { buildCalcContext, safeEvalExpression, tryAverageCalculation, tryCompoundInterest, tryDivisionCalculation, tryPercentCalculation, trySimpleInterest, tryRuleOfThree, trySimpleProbability } from "./calc";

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
  it("formata porcentagem com moeda apenas quando a pergunta informa R$", () => {\n    expect(tryPercentCalculation("15% de 200")?.formatted).toBe("30");\n    expect(tryPercentCalculation("15% de R$ 200")?.formatted).toContain("R$");\n  });\n  it("calcula juros compostos", () => {
    expect(tryCompoundInterest("juros compostos: capital R$ 1.000 a 2% ao mês por 12 meses")?.amount).toBeCloseTo(1268.24, 2);
  });
  it("calcula juros simples", () => {
    expect(trySimpleInterest("juros simples: capital R$ 1.000 a 2% ao mês por 12 meses")?.amount).toBe(1240);
  });

  it("calcula regra de três em situações comuns", () => {
    expect(tryRuleOfThree("Se 3 cadernos custam R$ 27, quanto custam 8 cadernos pelo mesmo preço unitário?")?.value).toBe(72);
    expect(tryRuleOfThree("Um carro percorre 180 km com 15 litros. Quantos litros gastará em 300 km, mantendo o consumo?")?.value).toBe(25);
    expect(tryRuleOfThree("Uma receita para 4 pessoas usa 300 g de farinha. Quanto será necessário para 10 pessoas?")?.value).toBe(750);
  });
  it("calcula probabilidades simples", () => {
    expect(trySimpleProbability("Uma urna tem 3 bolas vermelhas e 2 azuis. Qual a probabilidade percentual de retirar uma vermelha?")?.value).toBe(60);
    expect(trySimpleProbability("Ao lançar um dado honesto, qual a probabilidade percentual de sair número par?")?.value).toBe(50);
  });

  it("só injeta contexto quando há cálculo", () => {
    expect(buildCalcContext("quem descobriu o Brasil?")).toBe("");
    expect(buildCalcContext("quanto é 2 + 3 * 4")).toContain("CÁLCULO VERIFICADO PELO SERVIDOR");
  });

  it("calcula variações percentuais em linguagem natural", () => {
    expect(buildCalcContext("Um produto de R$ 500 recebeu desconto de 20%. Qual o preço final?")).toContain("400");
    expect(buildCalcContext("Um preço de R$ 800 aumentou 12%. Qual o novo preço?")).toContain("896");
  });
  it("remove pontuação final de expressões aritméticas", () => {
    expect(buildCalcContext("Calcule 960 - 275.")).toContain("685");
  });
  it("calcula divisão em linguagem natural", () => {
    expect(tryDivisionCalculation("Divida 1.440 por 12.")?.value).toBe(120);
    expect(buildCalcContext("Divida 1.440 por 12.")).toContain("120");
  });
  it("calcula média de uma lista", () => {
    expect(tryAverageCalculation("A média de 6, 8, 7, 9 e 10 é quanto?")?.value).toBe(8);
    expect(buildCalcContext("A média de 6, 8, 7, 9 e 10 é quanto?")).toContain("8");
  });
});
