import { describe, expect, it } from "vitest";
import { needsWebSearch, shouldAttachWebSearch } from "./search-trigger";

describe("needsWebSearch", () => {
  it.each([
    "quanto está o dólar hoje?",
    "qual a taxa Selic atual?",
    "feriados nacionais de 2026",
    "pesquise o edital aberto do INSS",
    "consulte o CNPJ 00.000.000/0001-91",
  ])("ativa para pedido de informação externa: %s", (text) => {
    expect(needsWebSearch(text)).toBe(true);
  });

  it.each([
    "oi",
    "qual a diferença entre mas e mais?",
    "quero treinar pelo método Pareto",
    "quanto é 15% de 200?",
  ])("não ativa para conversa ou cálculo local: %s", (text) => {
    expect(needsWebSearch(text)).toBe(false);
  });

  it("expõe o alias", () => {
    expect(shouldAttachWebSearch("quanto está o dólar hoje?")).toBe(true);
  });
});
