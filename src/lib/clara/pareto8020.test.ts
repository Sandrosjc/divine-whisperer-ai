import { describe, expect, it } from "vitest";
import {
  analisarPareto,
  atribuirAssunto,
  classificarPareto,
  contarAssuntos,
  gini,
  normalizar,
  priorizarEdital,
  similaridade,
  type Questao,
} from "./pareto8020";

const q = (disciplina: string, assunto: string, extra: Partial<Questao> = {}): Questao => ({
  disciplina,
  assunto,
  ...extra,
});
const repetir = (n: number, f: (i: number) => Questao): Questao[] =>
  Array.from({ length: n }, (_, i) => f(i));

/** 100 questões: A=40, B=25, C=15 (somam 80%) e D=6, E=5, F=4, G=3, H=2. */
function historico100(): Questao[] {
  const spec: [string, number][] = [
    ["A", 40],
    ["B", 25],
    ["C", 15],
    ["D", 6],
    ["E", 5],
    ["F", 4],
    ["G", 3],
    ["H", 2],
  ];
  return spec.flatMap(([a, n]) => repetir(n, () => q("Direito", `Assunto ${a}`)));
}

describe("texto", () => {
  it("normaliza acentos, caixa e pontuação", () => {
    expect(normalizar("  Direitos e Garantias, FUNDAMENTAIS!  ")).toBe(
      "direitos e garantias fundamentais",
    );
  });
  it("similaridade: contenção, sobreposição de palavras, vazio e sem palavras úteis", () => {
    expect(similaridade("Direitos e garantias fundamentais", "garantias fundamentais")).toBe(1);
    expect(
      similaridade("Crimes contra a administração pública", "Administração pública: crimes"),
    ).toBe(1);
    expect(similaridade("Concordância verbal e nominal", "Concordância nominal")).toBe(1);
    expect(similaridade("Regência verbal", "Regência nominal")).toBe(0.5);
    expect(similaridade("Porcentagem", "Geometria plana")).toBe(0);
    expect(similaridade("", "algo")).toBe(0);
    expect(similaridade("de da do", "em na no")).toBe(0);
  });
});

describe("contarAssuntos", () => {
  it("agrupa por disciplina e assunto sem diferenciar caixa nem acento, e conta bruto e ponderado", () => {
    const r = contarAssuntos([
      q("Direito", "Atos Administrativos"),
      q("direito", "atos administrativos"),
      q("Direito", "Licitações"),
    ]);
    expect(r).toHaveLength(2);
    const atos = r.find((x) => x.assunto === "Atos Administrativos");
    expect(atos).toMatchObject({ n: 2, peso: 2 });
  });
  it("ignora questões sem disciplina ou sem assunto", () => {
    expect(
      contarAssuntos([
        q("", "x"),
        q("Direito", "  "),
        { disciplina: "Direito" } as Questao,
        q("Direito", "ok"),
      ]),
    ).toHaveLength(1);
  });
  it("usa o peso da questão quando válido e 1 quando inválido", () => {
    const r = contarAssuntos([
      q("D", "a", { peso: 3 }),
      q("D", "a", { peso: -2 }),
      q("D", "a", { peso: Number.NaN }),
    ]);
    expect(r[0]?.peso).toBe(5);
  });
  it("decaimento: com meia-vida de 6 anos, uma prova 6 anos mais velha vale metade", () => {
    const r = contarAssuntos([q("D", "novo", { ano: 2024 }), q("D", "velho", { ano: 2018 })]);
    expect(r.find((x) => x.assunto === "novo")?.peso).toBe(1);
    expect(r.find((x) => x.assunto === "velho")?.peso).toBeCloseTo(0.5, 6);
  });
  it("registra primeiro e último ano, aceita ano de referência e ignora ano posterior à referência", () => {
    const r = contarAssuntos(
      [q("D", "a", { ano: 2020 }), q("D", "a", { ano: 2024 }), q("D", "a", { ano: 2022 })],
      { anoReferencia: 2022 },
    );
    expect(r[0]).toMatchObject({ primeiroAno: 2020, ultimoAno: 2024, n: 3 });
    expect(r[0]?.peso).toBeCloseTo(0.5 ** (2 / 6) + 1 + 1, 6); // 2024 > ref conta como idade 0
  });
  it("meia-vida 0 desliga o decaimento e questões sem ano não decaem", () => {
    expect(
      contarAssuntos([q("D", "a", { ano: 2000 }), q("D", "a", { ano: 2024 })], {
        meiaVidaAnos: 0,
      })[0]?.peso,
    ).toBe(2);
    const sem = contarAssuntos([q("D", "a"), q("D", "a", { ano: 2024 })])[0];
    expect(sem?.peso).toBe(2);
    expect(sem?.primeiroAno).toBe(2024);
  });
  it("fator da banca: questões da banca do aluno valem mais (padrão 2, ou o informado)", () => {
    const dados = [q("D", "a", { banca: "Cebraspe" }), q("D", "a", { banca: "FGV" }), q("D", "a")];
    expect(contarAssuntos(dados, { banca: "cebraspe" })[0]?.peso).toBe(4);
    expect(contarAssuntos(dados, { banca: "CEBRASPE", fatorBanca: 3 })[0]?.peso).toBe(5);
    expect(contarAssuntos(dados)[0]?.peso).toBe(3);
  });
  it("filtra por disciplina", () => {
    const r = contarAssuntos([q("Direito", "a"), q("Português", "b")], {
      disciplina: "portugues".replace("portugues", "Português"),
    });
    expect(r.map((x) => x.assunto)).toEqual(["b"]);
  });
});

describe("gini", () => {
  it("é 0 com menos de 2 itens, com pesos iguais ou sem peso; cresce com a concentração", () => {
    expect(gini([])).toBe(0);
    expect(gini([5])).toBe(0);
    expect(gini([0, 0, 0])).toBe(0);
    expect(gini([3, 3, 3, 3])).toBe(0);
    expect(gini([1, 1, 1, 100])).toBeGreaterThan(0.6);
    expect(gini([0, 1, 1, 100])).toBe(gini([1, 1, 100]));
  });
});

describe("classificarPareto", () => {
  const dados = (pesos: number[], disciplina = "D") =>
    pesos.map((peso, i) => ({ chave: `k${i}`, disciplina, peso }));
  it("classifica por soma acumulada: ALTA até 80%, MÉDIA até 95%, BAIXA o resto", () => {
    const r = classificarPareto(dados([50, 20, 10, 5, 5, 4, 3, 2, 1]));
    expect(r.map((x) => x.relevancia)).toEqual([
      "alta",
      "alta",
      "alta",
      "media",
      "media",
      "media",
      "media",
      "baixa",
      "baixa",
    ]);
    expect(r[2]?.acumulado).toBe(0.8);
    expect(r[0]?.share).toBe(0.5);
  });
  it("ordena do maior ao menor e desempata pela chave (estável)", () => {
    const r = classificarPareto([
      { chave: "b", peso: 1 },
      { chave: "a", peso: 1 },
      { chave: "c", peso: 5 },
    ]);
    expect(r.map((x) => x.chave)).toEqual(["c", "a", "b"]);
  });
  it("respeita cortes personalizados, inclusive corteMedia menor que corteAlta (ajustado)", () => {
    const r = classificarPareto(dados([60, 30, 10]), {
      corteAlta: 0.5,
      corteMedia: 0.4,
      garantirUmPorDisciplina: false,
    });
    expect(r.map((x) => x.relevancia)).toEqual(["alta", "baixa", "baixa"]);
  });
  it("maxAltaFracao limita quantos itens podem ser ALTA (mínimo 1)", () => {
    const r = classificarPareto(dados([20, 20, 20, 20, 20]), { maxAltaFracao: 0.4 });
    expect(r.filter((x) => x.relevancia === "alta")).toHaveLength(2);
    expect(
      classificarPareto(dados([1, 1, 1]), { maxAltaFracao: 0.01 }).filter(
        (x) => x.relevancia === "alta",
      ),
    ).toHaveLength(1);
  });
  it("peso zero ou negativo fica em BAIXA e total zero não quebra", () => {
    const r = classificarPareto(dados([0, -3]), { garantirUmPorDisciplina: false });
    expect(r.every((x) => x.relevancia === "baixa" && x.share === 0)).toBe(true);
    expect(classificarPareto([])).toEqual([]);
  });
  it("garante que o melhor assunto de cada disciplina não fique em BAIXA (e dá para desligar)", () => {
    const itens = [
      { chave: "a1", disciplina: "A", peso: 90 },
      { chave: "a2", disciplina: "A", peso: 8 },
      { chave: "b1", disciplina: "B", peso: 1 },
      { chave: "b2", disciplina: "B", peso: 1 },
      { chave: "sem", peso: 0.5 },
    ];
    const com = classificarPareto(itens, { corteAlta: 0.6, corteMedia: 0.9 });
    expect(com.find((x) => x.chave === "b1")?.relevancia).toBe("media");
    expect(com.find((x) => x.chave === "b2")?.relevancia).toBe("baixa");
    expect(com.find((x) => x.chave === "sem")?.relevancia).toBe("media"); // sem disciplina: agrupa no "vazio"
    const sem = classificarPareto(itens, {
      corteAlta: 0.6,
      corteMedia: 0.9,
      garantirUmPorDisciplina: false,
    });
    expect(sem.find((x) => x.chave === "b1")?.relevancia).toBe("baixa");
  });
});

describe("analisarPareto (histórico real)", () => {
  it("mede a concentração: 3 de 8 assuntos (37,5%) respondem por 80% das questões", () => {
    const r = analisarPareto(historico100());
    expect(r.resumo).toMatchObject({
      totalQuestoes: 100,
      assuntos: 8,
      assuntosAlta: 3,
      fracaoAssuntosAlta: 0.375,
      coberturaAlta: 0.8,
      confianca: "media",
    });
    expect(r.itens.slice(0, 3).map((i) => i.assunto)).toEqual([
      "Assunto A",
      "Assunto B",
      "Assunto C",
    ]);
    expect(r.resumo.concentracaoGini).toBeGreaterThan(0.4);
    expect(r.avisos).toEqual([]);
  });
  it("confiança pela quantidade de questões e aviso de amostra pequena", () => {
    expect(analisarPareto(repetir(300, (i) => q("D", `a${i % 7}`))).resumo.confianca).toBe("alta");
    const pouca = analisarPareto(repetir(10, (i) => q("D", `a${i % 3}`)));
    expect(pouca.resumo.confianca).toBe("baixa");
    expect(pouca.avisos[0]).toContain("Amostra pequena (10 questões)");
  });
  it("sem questões válidas: resumo zerado e aviso claro", () => {
    const r = analisarPareto([]);
    expect(r.resumo).toMatchObject({
      totalQuestoes: 0,
      assuntos: 0,
      fracaoAssuntosAlta: 0,
      coberturaAlta: 0,
    });
    expect(r.avisos[0]).toContain("Nenhuma questão válida");
  });
  it("recência: o mesmo assunto, mais recente, sobe no ranking", () => {
    const dados = [
      ...repetir(5, () => q("D", "antigo", { ano: 2012 })),
      ...repetir(4, () => q("D", "recente", { ano: 2024 })),
    ];
    const r = analisarPareto(dados);
    expect(r.itens[0]?.assunto).toBe("recente");
    expect(analisarPareto(dados, { meiaVidaAnos: 0 }).itens[0]?.assunto).toBe("antigo");
  });
});

describe("priorizarEdital", () => {
  const hist = () =>
    analisarPareto([
      ...repetir(40, () => q("Direito Constitucional", "Direitos e garantias fundamentais")),
      ...repetir(30, () => q("Direito Constitucional", "Administração pública")),
      ...repetir(10, () => q("Direito Constitucional", "Poder legislativo")),
      ...repetir(10, () => q("Português", "Interpretação de texto")),
      ...repetir(10, () => q("Português", "Crase")),
    ]).itens;
  const edital = [
    {
      disciplina: "Direito Constitucional",
      texto: "Direitos e garantias fundamentais: direitos individuais e coletivos",
    },
    { disciplina: "Direito Constitucional", texto: "Administração pública" },
    { disciplina: "Direito Constitucional", texto: "Poder legislativo" },
    { disciplina: "Direito Constitucional", texto: "Ordem social" },
    { disciplina: "Português", texto: "Interpretação de textos" },
    { disciplina: "Português", texto: "Crase" },
  ];
  it("liga os tópicos do edital ao histórico e classifica; o que não casou vira SEM DADOS", () => {
    const r = priorizarEdital(edital, hist());
    const por = (t: string) => r.itens.find((i) => i.texto.startsWith(t))!;
    expect(por("Direitos e garantias").relevancia).toBe("alta");
    expect(por("Direitos e garantias").questoes).toBe(40);
    expect(por("Ordem social")).toMatchObject({ semDados: true, peso: 0 });
    expect(r.resumo.semDados).toBe(1);
    expect(r.avisos.some((a) => a.includes("não casaram"))).toBe(true);
    expect(r.resumo.alta).toBeGreaterThan(0);
  });
  it("não conta a mesma questão duas vezes: o peso de um assunto é repartido entre os tópicos que casam", () => {
    const dois = [
      { disciplina: "Direito", texto: "Licitações e contratos" },
      { disciplina: "Direito", texto: "Licitações: modalidades" },
    ];
    const h = analisarPareto(repetir(100, () => q("Direito", "Licitações"))).itens;
    const r = priorizarEdital(dois, h);
    expect(r.itens.reduce((s, i) => s + i.questoes, 0)).toBeCloseTo(100, 6);
    expect(r.itens.every((i) => i.questoes === 50)).toBe(true);
  });
  it("só casa dentro da mesma disciplina", () => {
    const r = priorizarEdital(
      [{ disciplina: "Português", texto: "Administração pública" }],
      hist(),
    );
    expect(r.itens[0]?.semDados).toBe(true);
  });
  it("pesosDisciplina multiplica a disciplina (ex.: nº de questões do edital); valores inválidos são ignorados", () => {
    const base = priorizarEdital(edital, hist());
    const forte = priorizarEdital(edital, hist(), {
      pesosDisciplina: { português: 20, "Direito Constitucional": 0 },
    });
    const crase = (r: typeof base) => r.itens.find((i) => i.texto === "Crase")!;
    expect(crase(forte).peso).toBe(crase(base).peso * 20);
    const dc = (r: typeof base) => r.itens.find((i) => i.texto === "Poder legislativo")!;
    expect(dc(forte).peso).toBe(dc(base).peso);
  });
  it("limiar de semelhança é ajustável", () => {
    const e = [{ disciplina: "Português", texto: "Regência verbal" }];
    const h = analisarPareto(repetir(5, () => q("Português", "Regência nominal"))).itens;
    expect(priorizarEdital(e, h).itens[0]?.semDados).toBe(true);
    expect(priorizarEdital(e, h, { limiar: 0.5 }).itens[0]?.semDados).toBe(false);
  });
  it("edital vazio e histórico pequeno geram avisos, sem quebrar", () => {
    const vazio = priorizarEdital([], hist());
    expect(vazio.itens).toEqual([]);
    expect(vazio.avisos).toContain("O edital não tem tópicos para priorizar.");
    const pequeno = priorizarEdital(edital, analisarPareto([q("Português", "Crase")]).itens);
    expect(pequeno.resumo.confianca).toBe("baixa");
    expect(pequeno.avisos.some((a) => a.includes("Histórico pequeno"))).toBe(true);
  });
});

describe("atribuirAssunto", () => {
  const assuntos = ["Regra de três", "Porcentagem", "Juros simples e compostos"];
  it("escolhe o assunto cujas palavras aparecem no enunciado, preferindo o de maior nota", () => {
    expect(
      atribuirAssunto(
        "Um produto de R$ 200 teve desconto de 25%. Calcule a porcentagem do desconto.",
        assuntos,
      ),
    ).toBe("Porcentagem");
    expect(
      atribuirAssunto(
        "Aplique a regra de três para descobrir quantos dias levam 8 operários.",
        assuntos,
      ),
    ).toBe("Regra de três");
    expect(
      atribuirAssunto("Calcule os juros simples e compostos sobre o capital aplicado.", assuntos),
    ).toBe("Juros simples e compostos");
  });
  it("devolve undefined quando nada alcança o limiar, e o limiar é ajustável", () => {
    expect(
      atribuirAssunto("Analise o poema e identifique a figura de linguagem.", assuntos),
    ).toBeUndefined();
    expect(atribuirAssunto("Os juros do banco subiram.", assuntos)).toBeUndefined();
    expect(atribuirAssunto("Os juros do banco subiram.", assuntos, 0.3)).toBe(
      "Juros simples e compostos",
    );
    expect(atribuirAssunto("qualquer texto", [])).toBeUndefined();
  });
  it("em empate de nota, mantém o primeiro da lista", () => {
    expect(atribuirAssunto("porcentagem e regra de tres", ["Regra de três", "Porcentagem"])).toBe(
      "Regra de três",
    );
  });
});
