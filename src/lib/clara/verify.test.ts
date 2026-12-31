import { describe, expect, it } from "vitest";
import { buildSelfCheckRules, verifyClaraAnswer } from "./verify";

describe("buildSelfCheckRules", () => {
  it("retorna string vazia quando nenhuma regra se aplica", () => {
    expect(buildSelfCheckRules({ hasCalc: false, hasSearch: false, isAdvanced: false })).toBe("");
  });

  it("inclui a regra de cálculo", () => {
    expect(buildSelfCheckRules({ hasCalc: true, hasSearch: false, isAdvanced: false }))
      .toContain("CÁLCULO VERIFICADO PELO SERVIDOR");
  });

  it("inclui a regra de pesquisa", () => {
    expect(buildSelfCheckRules({ hasCalc: false, hasSearch: true, isAdvanced: false }))
      .toContain("cite a URL da fonte");
  });

  it("inclui a regra avançada", () => {
    expect(buildSelfCheckRules({ hasCalc: false, hasSearch: false, isAdvanced: true }))
      .toContain("diferencie fatos de estimativas");
  });
});

describe("verifyClaraAnswer", () => {
  it("aprova resposta limpa com link e número correto", () => {
    expect(verifyClaraAnswer("O resultado é 1.234,56. Fonte: https://exemplo.gov.br", {
      expectedNumbers: ["1234.56"],
      hadSearch: true,
    })).toEqual({ ok: true, issues: [] });
  });

  it("detecta promessa proibida de aprovação", () => {
    expect(verifyClaraAnswer("Garanto sua aprovação no concurso.").issues)
      .toEqual(expect.arrayContaining([expect.objectContaining({ code: "forbidden_promise" })]));
  });

  it("detecta alegação de nota oficial do INEP sem ressalva", () => {
    expect(verifyClaraAnswer("Esta é a nota oficial do INEP.").issues)
      .toEqual(expect.arrayContaining([expect.objectContaining({ code: "official_essay_claim" })]));
  });

  it("detecta falta de fonte quando houve pesquisa", () => {
    expect(verifyClaraAnswer("A informação atual é esta.", { hadSearch: true }).issues)
      .toEqual(expect.arrayContaining([expect.objectContaining({ code: "missing_source" })]));
  });

  it("detecta divergência no número esperado", () => {
    expect(verifyClaraAnswer("O resultado é 150.", { expectedNumbers: ["200"] }).issues)
      .toEqual(expect.arrayContaining([expect.objectContaining({ code: "calc_mismatch" })]));
  });

  it("aceita limitação de dados sem inventar link", () => {
    expect(verifyClaraAnswer("Não consegui verificar esse dado com as fontes disponíveis.", {
      hadSearch: true,
    })).toEqual({ ok: true, issues: [] });
  });

  it("detecta análise econômica rasa quando fatores práticos são obrigatórios", () => {
    const result = verifyClaraAnswer("Vale a pena plantar nessa área. A produção pode ser boa.", {
      requireBusinessFactors: true,
    });
    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: "missing_analysis" }),
    ]));
  });

  it("aprova análise econômica que cobre fatores práticos suficientes", () => {
    const result = verifyClaraAnswer(
      "O investimento inicial deve ser calculado; a demanda dos clientes e o preço de venda precisam ser pesquisados. Também estime perdas e impostos.",
      { requireBusinessFactors: true },
    );
    expect(result).toEqual({ ok: true, issues: [] });
  });
});
