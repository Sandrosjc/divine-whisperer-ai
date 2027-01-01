/**
 * ALGORITMO PARETO 80/20 PARA CONCURSOS E ENEM
 * ============================================
 * TypeScript puro, sem dependências, sem rede e sem banco: você passa as questões históricas (ENEM, provas de concursos)
 * e ele devolve quais ASSUNTOS concentram a maior parte das questões. É contagem REAL, não opinião.
 *
 * Como funciona, em 4 passos:
 *  1. contarAssuntos(): agrupa as questões por (disciplina, assunto) e soma um PESO por questão:
 *       peso = peso da questão × decaimento por idade (provas recentes valem mais) × fator da banca (se for a banca do aluno).
 *  2. classificarPareto(): ordena do mais cobrado ao menos cobrado, soma a participação acumulada e classifica:
 *       ALTA  = os assuntos que, juntos, respondem por até 80% do peso;  MÉDIA = até 95%;  BAIXA = o resto.
 *  3. analisarPareto(): faz 1 + 2 e devolve o resumo HONESTO da concentração, por exemplo
 *       "17% dos assuntos respondem por 80% das questões". O número é medido nos seus dados, não prometido.
 *  4. priorizarEdital(): leva o ranking para o EDITAL do aluno, ligando cada tópico do edital aos assuntos do histórico
 *       (por similaridade de texto) e repartindo o peso sem contar duas vezes.
 *
 * Regra de ouro: quem usa este arquivo NUNCA deve afirmar "20% do edital cai 80%" sem olhar `resumo.fracaoAssuntosAlta`.
 * Com poucas questões (menos de 80) o resultado vem marcado com confiança "baixa".
 */

export type Questao = {
  id?: string | number;
  /** Ex.: "Direito Constitucional", "Matemática", "Ciências Humanas". */
  disciplina: string;
  /** Assunto/tópico da questão, o mais específico possível. Ex.: "Direitos e garantias fundamentais". */
  assunto: string;
  ano?: number;
  /** Ex.: "Cebraspe", "FGV", "ENEM". */
  banca?: string;
  /** Peso extra (padrão 1). */
  peso?: number;
};

export type Relevancia = "alta" | "media" | "baixa";
export type Confianca = "alta" | "media" | "baixa";

export type Opcoes = {
  /** Fim da faixa ALTA (padrão 0,80). */
  corteAlta?: number;
  /** Fim da faixa MÉDIA (padrão 0,95). */
  corteMedia?: number;
  /** Teto opcional da fração de assuntos que podem ser ALTA (ex.: 0,3). Sem teto, quem decide é o dado. */
  maxAltaFracao?: number;
  /** Anos para o peso cair pela metade (padrão 6). Use 0 para desligar o decaimento. */
  meiaVidaAnos?: number;
  /** Ano de referência do decaimento (padrão: o maior ano presente nos dados). */
  anoReferencia?: number;
  /** Banca do aluno: questões dela valem `fatorBanca` vezes mais. */
  banca?: string;
  /** Padrão 2. */
  fatorBanca?: number;
  /** Só considera esta disciplina. */
  disciplina?: string;
  /** Garante que o melhor assunto de cada disciplina nunca fique em BAIXA (padrão true). */
  garantirUmPorDisciplina?: boolean;
};

export type EstatisticaAssunto = {
  chave: string;
  disciplina: string;
  assunto: string;
  /** Quantidade bruta de questões. */
  n: number;
  /** Soma dos pesos (com decaimento e banca). */
  peso: number;
  primeiroAno?: number | undefined;
  ultimoAno?: number | undefined;
};

export type ItemPareto = EstatisticaAssunto & {
  share: number;
  acumulado: number;
  relevancia: Relevancia;
};

export type ResumoPareto = {
  totalQuestoes: number;
  assuntos: number;
  assuntosAlta: number;
  /** FRAÇÃO MEDIDA dos assuntos necessários para chegar a 80% do peso (0 a 1). */
  fracaoAssuntosAlta: number;
  /** Quanto do peso total a faixa ALTA realmente cobre (0 a 1). */
  coberturaAlta: number;
  /** 0 = todos os assuntos caem igual; perto de 1 = poucos assuntos concentram tudo. */
  concentracaoGini: number;
  confianca: Confianca;
};

export type ResultadoPareto = { itens: ItemPareto[]; resumo: ResumoPareto; avisos: string[] };

// ---------------------------------------------------------------- texto
const STOP = new Set([
  "de",
  "da",
  "do",
  "das",
  "dos",
  "e",
  "em",
  "a",
  "o",
  "as",
  "os",
  "para",
  "por",
  "com",
  "na",
  "no",
  "nas",
  "nos",
  "ao",
  "aos",
  "um",
  "uma",
  "que",
  "se",
  "ou",
  "sobre",
  "entre",
  "sua",
  "seu",
]);

/** Minúsculas, sem acento e sem pontuação. */
export function normalizar(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const raiz = (t: string) => (t.length > 4 && t.endsWith("s") ? t.slice(0, -1) : t);
const tokens = (s: string): Set<string> =>
  new Set(
    normalizar(s)
      .split(" ")
      .filter((t) => t.length >= 3 && !STOP.has(t))
      .map(raiz),
  );

/** Semelhança entre dois textos, de 0 a 1: 1 se um contém o outro; senão, palavras em comum ÷ palavras do menor texto. */
export function similaridade(a: string, b: string): number {
  const na = normalizar(a);
  const nb = normalizar(b);
  if (!na || !nb) return 0;
  if (na.includes(nb) || nb.includes(na)) return 1;
  const ta = tokens(a);
  const tb = tokens(b);
  const menor = Math.min(ta.size, tb.size);
  if (menor === 0) return 0;
  let comum = 0;
  for (const t of ta) if (tb.has(t)) comum++;
  return comum / menor;
}

/**
 * Atribui um assunto a uma questão que NÃO traz o assunto marcado, comparando o enunciado com uma lista de assuntos conhecidos
 * (por exemplo, os tópicos do edital). Heurística: exige que `limiar` (padrão 80%) das palavras do assunto apareçam no enunciado.
 * Confira uma amostra à mão antes de confiar nos números.
 */
export function atribuirAssunto(
  enunciado: string,
  assuntos: string[],
  limiar = 0.8,
): string | undefined {
  let melhor: { assunto: string; nota: number } | undefined;
  for (const assunto of assuntos) {
    const nota = similaridade(enunciado, assunto);
    if (nota >= limiar && (!melhor || nota > melhor.nota)) melhor = { assunto, nota };
  }
  return melhor?.assunto;
}

// ---------------------------------------------------------------- 1. contagem
const decaimento = (ano: number | undefined, ref: number | undefined, meiaVida: number): number => {
  if (ano === undefined || ref === undefined || meiaVida <= 0) return 1;
  return 0.5 ** (Math.max(0, ref - ano) / meiaVida);
};

export function contarAssuntos(questoes: Questao[], opts: Opcoes = {}): EstatisticaAssunto[] {
  const meiaVida = opts.meiaVidaAnos ?? 6;
  const fatorBanca = opts.fatorBanca ?? 2;
  const banca = opts.banca ? normalizar(opts.banca) : undefined;
  const filtroDisc = opts.disciplina ? normalizar(opts.disciplina) : undefined;
  const validas = questoes.filter(
    (q) =>
      q.assunto?.trim() &&
      q.disciplina?.trim() &&
      (filtroDisc === undefined || normalizar(q.disciplina) === filtroDisc),
  );
  const anos = validas
    .map((q) => q.ano)
    .filter((a): a is number => typeof a === "number" && Number.isFinite(a));
  const ref = opts.anoReferencia ?? (anos.length ? Math.max(...anos) : undefined);

  const mapa = new Map<string, EstatisticaAssunto>();
  for (const q of validas) {
    const peso0 = q.peso !== undefined && Number.isFinite(q.peso) && q.peso > 0 ? q.peso : 1;
    const peso =
      peso0 *
      decaimento(q.ano, ref, meiaVida) *
      (banca && q.banca && normalizar(q.banca) === banca ? fatorBanca : 1);
    const chave = `${normalizar(q.disciplina)}|${normalizar(q.assunto)}`;
    const atual = mapa.get(chave) ?? {
      chave,
      disciplina: q.disciplina.trim(),
      assunto: q.assunto.trim(),
      n: 0,
      peso: 0,
    };
    atual.n += 1;
    atual.peso += peso;
    if (typeof q.ano === "number") {
      atual.primeiroAno =
        atual.primeiroAno === undefined ? q.ano : Math.min(atual.primeiroAno, q.ano);
      atual.ultimoAno = atual.ultimoAno === undefined ? q.ano : Math.max(atual.ultimoAno, q.ano);
    }
    mapa.set(chave, atual);
  }
  return [...mapa.values()];
}

// ---------------------------------------------------------------- 2. Pareto
const arred = (n: number, c = 10000) => Math.round(n * c) / c;
/** Tolerância numérica: 0,5 + 0,2 + 0,1 não vale exatamente 0,8 em ponto flutuante, e a fronteira dos 80% precisa ser exata. */
const EPS = 1e-9;

/** Índice de Gini (0 a 1) dos pesos: mede o quanto poucos itens concentram tudo. */
export function gini(pesos: number[]): number {
  const v = pesos.filter((p) => p > 0).sort((a, b) => a - b);
  const n = v.length;
  const soma = v.reduce((s, x) => s + x, 0);
  if (n < 2 || soma === 0) return 0;
  const ponderada = v.reduce((s, x, i) => s + (i + 1) * x, 0);
  return arred(Math.max(0, (2 * ponderada) / (n * soma) - (n + 1) / n));
}

/**
 * Classifica qualquer lista com `peso` pelo método de Pareto (ordenada do maior ao menor, com desempate estável pelo texto).
 * Itens com peso zero ficam sempre em BAIXA.
 */
export function classificarPareto<T extends { peso: number; chave: string; disciplina?: string }>(
  itens: T[],
  opts: Pick<Opcoes, "corteAlta" | "corteMedia" | "maxAltaFracao" | "garantirUmPorDisciplina"> = {},
): (T & { share: number; acumulado: number; relevancia: Relevancia })[] {
  const corteAlta = opts.corteAlta ?? 0.8;
  const corteMedia = Math.max(corteAlta, opts.corteMedia ?? 0.95);
  const ordenados = [...itens].sort((a, b) => b.peso - a.peso || a.chave.localeCompare(b.chave));
  const total = ordenados.reduce((s, i) => s + Math.max(0, i.peso), 0);
  const maxAlta =
    opts.maxAltaFracao !== undefined
      ? Math.max(1, Math.ceil(opts.maxAltaFracao * ordenados.length))
      : Infinity;
  let acum = 0;
  let nAlta = 0;
  const out = ordenados.map((i) => {
    const share = total > 0 ? Math.max(0, i.peso) / total : 0;
    const antes = acum;
    acum += share;
    let relevancia: Relevancia = "baixa";
    if (i.peso > 0) {
      if (antes < corteAlta - EPS && nAlta < maxAlta) {
        relevancia = "alta";
        nAlta++;
      } else if (antes < corteMedia - EPS) relevancia = "media";
    }
    return { ...i, share: arred(share), acumulado: arred(Math.min(1, acum)), relevancia };
  });
  if (opts.garantirUmPorDisciplina !== false) {
    const vistas = new Set<string>();
    for (const i of out) {
      const d = i.disciplina ?? "";
      if (vistas.has(d)) continue;
      vistas.add(d);
      if (i.relevancia === "baixa" && i.peso > 0) i.relevancia = "media";
    }
  }
  return out;
}

const confiancaDe = (totalQuestoes: number): Confianca =>
  totalQuestoes >= 300 ? "alta" : totalQuestoes >= 80 ? "media" : "baixa";

// ---------------------------------------------------------------- 3. análise do histórico
export function analisarPareto(questoes: Questao[], opts: Opcoes = {}): ResultadoPareto {
  const estat = contarAssuntos(questoes, opts);
  const itens = classificarPareto(estat, opts);
  const totalQuestoes = estat.reduce((s, e) => s + e.n, 0);
  const alta = itens.filter((i) => i.relevancia === "alta");
  const avisos: string[] = [];
  const confianca = confiancaDe(totalQuestoes);
  if (itens.length === 0)
    avisos.push("Nenhuma questão válida: informe disciplina e assunto em cada questão.");
  else if (confianca === "baixa")
    avisos.push(
      `Amostra pequena (${totalQuestoes} questões): trate o ranking como indício, não como regra.`,
    );
  return {
    itens,
    resumo: {
      totalQuestoes,
      assuntos: itens.length,
      assuntosAlta: alta.length,
      fracaoAssuntosAlta: itens.length ? arred(alta.length / itens.length) : 0,
      coberturaAlta: arred(alta.reduce((s, i) => s + i.share, 0)),
      concentracaoGini: gini(estat.map((e) => e.peso)),
      confianca,
    },
    avisos,
  };
}

// ---------------------------------------------------------------- 4. edital do aluno
export type TopicoEdital = { disciplina: string; texto: string };

export type ItemEdital = {
  chave: string;
  disciplina: string;
  texto: string;
  peso: number;
  share: number;
  acumulado: number;
  relevancia: Relevancia;
  /** Quantidade bruta de questões do histórico ligadas a este tópico. */
  questoes: number;
  /** Verdadeiro quando nenhum assunto do histórico casou: "baixa" aqui significa SEM DADOS, não "não cai". */
  semDados: boolean;
};

export type ResultadoEdital = {
  itens: ItemEdital[];
  resumo: {
    topicos: number;
    semDados: number;
    alta: number;
    coberturaAlta: number;
    confianca: Confianca;
  };
  avisos: string[];
};

export type OpcoesEdital = Opcoes & {
  /** Semelhança mínima (0 a 1) para ligar um tópico do edital a um assunto do histórico (padrão 0,6). */
  limiar?: number;
  /** Multiplicadores por disciplina, por exemplo pelo nº de questões do edital: { "Língua Portuguesa": 20 }. */
  pesosDisciplina?: Record<string, number>;
};

/**
 * Liga cada assunto do histórico aos tópicos do edital da MESMA disciplina e reparte o peso igualmente entre os que casaram
 * (assim nenhuma questão é contada duas vezes). Depois aplica Pareto só no que o aluno vai estudar.
 */
export function priorizarEdital(
  topicos: TopicoEdital[],
  historico: EstatisticaAssunto[],
  opts: OpcoesEdital = {},
): ResultadoEdital {
  const limiar = opts.limiar ?? 0.6;
  const pesosDisc = new Map(
    Object.entries(opts.pesosDisciplina ?? {}).map(([k, v]) => [normalizar(k), v]),
  );
  const base = topicos.map((t, i) => ({
    chave: `t${i}`,
    disciplina: t.disciplina,
    texto: t.texto,
    peso: 0,
    questoes: 0,
  }));
  for (const h of historico) {
    const alvos = base.filter(
      (b) =>
        normalizar(b.disciplina) === normalizar(h.disciplina) &&
        similaridade(b.texto, h.assunto) >= limiar,
    );
    for (const b of alvos) {
      b.peso += h.peso / alvos.length;
      b.questoes += h.n / alvos.length;
    }
  }
  for (const b of base) {
    const m = pesosDisc.get(normalizar(b.disciplina));
    if (m !== undefined && m > 0) b.peso *= m;
  }
  const classif = classificarPareto(base, opts);
  const itens: ItemEdital[] = classif.map((c) => ({
    chave: c.chave,
    disciplina: c.disciplina,
    texto: c.texto,
    peso: arred(c.peso),
    share: c.share,
    acumulado: c.acumulado,
    relevancia: c.relevancia,
    questoes: arred(c.questoes, 100),
    semDados: c.peso === 0,
  }));
  const totalHist = historico.reduce((s, h) => s + h.n, 0);
  const confianca = confiancaDe(totalHist);
  const semDados = itens.filter((i) => i.semDados).length;
  const avisos: string[] = [];
  if (topicos.length === 0) avisos.push("O edital não tem tópicos para priorizar.");
  if (semDados > 0 && topicos.length > 0)
    avisos.push(
      `${semDados} tópico(s) não casaram com nenhum assunto do histórico: não dá para dizer que não caem. Revise-os por último, com cautela.`,
    );
  if (confianca === "baixa" && topicos.length > 0)
    avisos.push(`Histórico pequeno (${totalHist} questões): ranking indicativo.`);
  return {
    itens,
    resumo: {
      topicos: itens.length,
      semDados,
      alta: itens.filter((i) => i.relevancia === "alta").length,
      coberturaAlta: arred(
        itens.filter((i) => i.relevancia === "alta").reduce((s, i) => s + i.share, 0),
      ),
      confianca,
    },
    avisos,
  };
}
