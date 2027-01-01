import { describe, expect, it } from "vitest";
import {
  diasEntre,
  gerarPlano,
  intercalar,
  planoSemanal,
  proximosDias,
  somarDias,
  type EntradaPlano,
  type TopicoPlano,
} from "./planoAtaque";

describe("datas do plano de ataque", () => {
  it("soma dias corretamente na virada de mês e de ano", () => {
    expect(somarDias("2027-01-31", 1)).toBe("2027-02-01");
    expect(somarDias("2027-12-31", 1)).toBe("2028-01-01");
    expect(somarDias("2028-02-28", 1)).toBe("2028-02-29");
    expect(somarDias("2028-03-01", -1)).toBe("2028-02-29");
  });

  it("calcula diferenças exatas entre datas, inclusive mês e ano", () => {
    expect(diasEntre("2027-01-31", "2027-02-01")).toBe(1);
    expect(diasEntre("2027-12-31", "2028-01-01")).toBe(1);
    expect(diasEntre("2028-02-28", "2028-03-01")).toBe(2);
    expect(diasEntre("2027-03-01", "2027-01-01")).toBe(-59);
  });
});

describe("intercalar", () => {
  it("alterna disciplinas e não repete a mesma em sequência quando há alternativas", () => {
    const itens = [
      { disciplina: "Português", id: "P1" },
      { disciplina: "Português", id: "P2" },
      { disciplina: "Português", id: "P3" },
      { disciplina: "Matemática", id: "M1" },
      { disciplina: "Matemática", id: "M2" },
      { disciplina: "História", id: "H1" },
    ];

    const resultado = intercalar(itens);

    expect(resultado.map((item) => item.id)).toEqual(["P1", "M1", "H1", "P2", "M2", "P3"]);
    for (let i = 1; i < resultado.length; i++) {
      expect(resultado[i]?.disciplina).not.toBe(resultado[i - 1]?.disciplina);
    }
  });
});

const topicos: TopicoPlano[] = [
  { chave: "port-alta", disciplina: "Português", texto: "Interpretação de texto", relevancia: "alta" },
  { chave: "mat-alta", disciplina: "Matemática", texto: "Porcentagem", relevancia: "alta" },
  { chave: "hist-media", disciplina: "História", texto: "Brasil República", relevancia: "media" },
  { chave: "dir-reforco", disciplina: "Direito", texto: "Atos administrativos", relevancia: "alta", reforco: true },
  { chave: "geo-baixa", disciplina: "Geografia", texto: "Climas do Brasil", relevancia: "baixa" },
];

const entrada = (alteracoes: Partial<EntradaPlano> = {}): EntradaPlano => ({
  hoje: "2027-01-04",
  dataProva: "2027-03-15",
  horasPorDia: 3,
  topicos,
  ...alteracoes,
});

describe("gerarPlano", () => {
  it("é determinístico: a mesma entrada produz exatamente o mesmo plano", () => {
    expect(gerarPlano(entrada())).toEqual(gerarPlano(entrada()));
  });

  it("inclui as fases previstas e respeita domingo como dia padrão de descanso", () => {
    const plano = gerarPlano(entrada());
    const fases = plano.fases.map((fase) => fase.nome);

    expect(fases).toEqual(["base", "media", "revisao", "reta_final"]);
    expect(plano.dias.every((dia) => new Date(`${dia.data}T00:00:00Z`).getUTCDay() !== 0)).toBe(true);
    expect(plano.dias.some((dia) => dia.data === "2027-01-10")).toBe(false);
  });

  it("exclui tópicos de relevância baixa da fila principal", () => {
    const plano = gerarPlano(entrada());
    const textosDosBlocos = plano.dias.flatMap((dia) => dia.blocos.flatMap((bloco) => bloco.foco));

    expect(textosDosBlocos.some((foco) => foco.includes("Climas do Brasil"))).toBe(false);
    expect(plano.naoCouberam).not.toContain("geo-baixa");
  });

  it("inclui tópico marcado com reforco na revisão", () => {
    const plano = gerarPlano(entrada());
    const focosDeRevisao = plano.dias
      .flatMap((dia) => dia.blocos)
      .filter((bloco) => bloco.tipo === "revisao")
      .flatMap((bloco) => bloco.foco);

    expect(focosDeRevisao.some((foco) => foco.includes("Atos administrativos"))).toBe(true);
  });

  it("retorna erro quando a data da prova é inválida", () => {
    const plano = gerarPlano(entrada({ dataProva: "data-invalida" }));
    expect(plano.erro).toBeTruthy();
  });

  it("retorna erro quando a quantidade de horas é inválida", () => {
    const plano = gerarPlano(entrada({ horasPorDia: Number.NaN }));
    expect(plano.erro).toBeTruthy();
  });
});

describe("textos do plano", () => {
  it("gera plano semanal e próximos dias legíveis e não vazios para um plano válido", () => {
    const plano = gerarPlano(entrada());

    expect(plano.erro).toBeUndefined();
    expect(planoSemanal(plano).trim().length).toBeGreaterThan(0);
    expect(proximosDias(plano).trim().length).toBeGreaterThan(0);
  });
});
