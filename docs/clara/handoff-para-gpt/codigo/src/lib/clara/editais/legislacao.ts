/**
 * Tabela EDITORIAL de prioridades por tema e dos artigos-chave de cada lei.
 *
 * HONESTIDADE: isto é um julgamento editorial do time sobre o que costuma ter peso em provas de concurso. NÃO é estatística
 * e nunca deve ser apresentado como "X% das questões". Quando houver contagem real (TopicStats), ela substitui estes números.
 * Os números de artigos foram escritos com cuidado, mas leis mudam: rode scripts/verify-legislacao.mjs e confira no Planalto.
 */
import { norm } from "./text";
import type { Carreira, DisciplinaId } from "./types";

export type LeiArtigos = { lei: string; artigos: string[] };

export type Regra = {
  disc: DisciplinaId;
  /** Trechos (sem acento, minúsculos) que identificam o tema. Basta um aparecer no tópico. */
  any: string[];
  /** Multiplicador editorial: 1 = neutro; acima de 1 = costuma pesar mais; abaixo de 1 = costuma pesar menos. */
  prior: number;
  /** Carreiras em que o tema pesa mais ainda (multiplica o prior). */
  boost?: Partial<Record<Carreira, number>>;
  leis?: LeiArtigos[];
  porque: string;
};

const CF = "Constituição Federal (CF/88)";
const CP = "Código Penal (Decreto-Lei 2.848/1940)";
const CPP = "Código de Processo Penal (Decreto-Lei 3.689/1941)";

export const REGRAS: Regra[] = [
  // ---------- Direito Constitucional ----------
  {
    disc: "dir_constitucional",
    any: [
      "direitos e garantias fundamentais",
      "direitos e deveres individuais",
      "direitos individuais e coletivos",
    ],
    prior: 1.9,
    leis: [
      {
        lei: CF,
        artigos: [
          "art. 5º (incisos de liberdade, devido processo legal, presunção de inocência, prisão e inviolabilidades)",
        ],
      },
    ],
    porque: "núcleo do Direito Constitucional na maioria das provas",
  },
  {
    disc: "dir_constitucional",
    any: ["direitos sociais", "direitos dos trabalhadores", "nacionalidade", "direitos politicos"],
    prior: 1.3,
    leis: [
      {
        lei: CF,
        artigos: [
          "arts. 6º a 11 (direitos sociais)",
          "arts. 12 e 13 (nacionalidade)",
          "arts. 14 a 16 (direitos políticos)",
        ],
      },
    ],
    porque: "complementam os direitos fundamentais",
  },
  {
    disc: "dir_constitucional",
    any: ["principios fundamentais", "fundamentos da republica"],
    prior: 1.4,
    leis: [{ lei: CF, artigos: ["arts. 1º a 4º (princípios fundamentais)"] }],
    porque: "base cobrada em quase toda prova",
  },
  {
    disc: "dir_constitucional",
    any: ["administracao publica"],
    prior: 1.6,
    leis: [
      {
        lei: CF,
        artigos: [
          "art. 37 (princípios, concurso, acumulação)",
          "arts. 38 a 41 (servidores e estabilidade)",
        ],
      },
    ],
    porque: "liga Constitucional ao Administrativo",
  },
  {
    disc: "dir_constitucional",
    any: ["seguranca publica"],
    prior: 1.2,
    boost: { policial: 1.5 },
    leis: [{ lei: CF, artigos: ["art. 144 (órgãos da segurança pública)"] }],
    porque: "tema específico das carreiras policiais",
  },
  {
    disc: "dir_constitucional",
    any: [
      "organizacao do estado",
      "organizacao politico administrativa",
      "competencias da uniao",
      "repartição de competencias",
    ],
    prior: 1.4,
    leis: [
      {
        lei: CF,
        artigos: ["arts. 18 a 43 (organização do Estado)", "arts. 21 a 24 (competências)"],
      },
    ],
    porque: "federalismo e competências caem com frequência",
  },
  {
    disc: "dir_constitucional",
    any: ["poder executivo"],
    prior: 1.2,
    leis: [{ lei: CF, artigos: ["arts. 76 a 91"] }],
    porque: "poderes da República",
  },
  {
    disc: "dir_constitucional",
    any: ["poder legislativo"],
    prior: 1.2,
    leis: [{ lei: CF, artigos: ["arts. 44 a 75 (inclui fiscalização, arts. 70 a 75)"] }],
    porque: "poderes da República",
  },
  {
    disc: "dir_constitucional",
    any: ["poder judiciario"],
    prior: 1.2,
    leis: [{ lei: CF, artigos: ["arts. 92 a 126"] }],
    porque: "poderes da República",
  },
  {
    disc: "dir_constitucional",
    any: ["controle de constitucionalidade"],
    prior: 1.5,
    boost: { tribunais: 1.2 },
    leis: [{ lei: CF, artigos: ["art. 102, I, a", "art. 103 (legitimados)"] }],
    porque: "tema clássico e cobrado em detalhes",
  },
  {
    disc: "dir_constitucional",
    any: ["funcoes essenciais a justica", "ministerio publico", "defensoria"],
    prior: 1.1,
    boost: { tribunais: 1.3 },
    leis: [{ lei: CF, artigos: ["arts. 127 a 135"] }],
    porque: "importante para tribunais e MP",
  },
  {
    disc: "dir_constitucional",
    any: ["ordem social", "ordem economica"],
    prior: 0.8,
    leis: [
      { lei: CF, artigos: ["arts. 170 a 192 (ordem econômica)", "arts. 193 a 232 (ordem social)"] },
    ],
    porque: "costuma pesar menos, salvo se o edital destacar",
  },
  {
    disc: "dir_constitucional",
    any: [
      "historico",
      "evolucao historica",
      "constituicoes brasileiras",
      "adct",
      "disposicoes transitorias",
    ],
    prior: 0.6,
    porque: "baixo retorno para o esforço (editorial)",
  },
  // ---------- Direito Administrativo ----------
  {
    disc: "dir_administrativo",
    any: ["atos administrativos", "ato administrativo"],
    prior: 1.8,
    porque: "tema central: atributos, elementos, vícios e extinção",
  },
  {
    disc: "dir_administrativo",
    any: [
      "poderes administrativos",
      "poder de policia",
      "poder disciplinar",
      "poder hierarquico",
      "poder regulamentar",
    ],
    prior: 1.5,
    leis: [
      {
        lei: "Código Tributário Nacional (Lei 5.172/1966)",
        artigos: ["art. 78 (poder de polícia)"],
      },
    ],
    porque: "cobrado em conceito e em casos",
  },
  {
    disc: "dir_administrativo",
    any: ["licitacoes", "licitacao", "contratos administrativos"],
    prior: 1.7,
    leis: [
      {
        lei: "Lei de Licitações (Lei 14.133/2021)",
        artigos: [
          "art. 5º (princípios)",
          "art. 28 (modalidades)",
          "art. 74 (inexigibilidade)",
          "art. 75 (dispensa)",
        ],
      },
    ],
    porque: "lei nova e muito cobrada",
  },
  {
    disc: "dir_administrativo",
    any: ["improbidade"],
    prior: 1.6,
    leis: [
      {
        lei: "Lei de Improbidade (Lei 8.429/1992, com a Lei 14.230/2021)",
        artigos: [
          "art. 9º (enriquecimento ilícito)",
          "art. 10 (dano ao erário)",
          "art. 11 (violação de princípios)",
        ],
      },
    ],
    porque: "alterada em 2021: atenção ao texto atual",
  },
  {
    disc: "dir_administrativo",
    any: ["processo administrativo"],
    prior: 1.6,
    leis: [
      {
        lei: "Processo Administrativo Federal (Lei 9.784/1999)",
        artigos: [
          "art. 2º (princípios)",
          "arts. 48 e 49 (dever de decidir e prazo)",
          "art. 54 (decadência)",
          "art. 55 (convalidação)",
        ],
      },
    ],
    porque: "letra da lei muito cobrada",
  },
  {
    disc: "dir_administrativo",
    any: ["servidores publicos", "agentes publicos", "regime juridico dos servidores"],
    prior: 1.6,
    leis: [
      {
        lei: "Regime dos Servidores Federais (Lei 8.112/1990)",
        artigos: [
          "art. 116 (deveres)",
          "art. 117 (proibições)",
          "art. 127 (penalidades)",
          "art. 132 (demissão)",
        ],
      },
      { lei: CF, artigos: ["arts. 37 a 41"] },
    ],
    porque: "tema recorrente em todas as carreiras",
  },
  {
    disc: "dir_administrativo",
    any: ["responsabilidade civil do estado", "responsabilidade do estado"],
    prior: 1.5,
    leis: [{ lei: CF, artigos: ["art. 37, § 6º"] }],
    porque: "regra constitucional objetiva muito cobrada",
  },
  {
    disc: "dir_administrativo",
    any: [
      "organizacao administrativa",
      "administracao direta e indireta",
      "autarquias",
      "fundacoes",
      "empresas publicas",
    ],
    prior: 1.4,
    leis: [
      {
        lei: "Decreto-Lei 200/1967",
        artigos: ["art. 4º (administração direta e indireta)", "art. 5º (conceitos)"],
      },
    ],
    porque: "estrutura da administração",
  },
  {
    disc: "dir_administrativo",
    any: ["servicos publicos", "concessao", "permissao", "parcerias publico privadas"],
    prior: 1.1,
    leis: [{ lei: "Lei de Concessões (Lei 8.987/1995) e PPP (Lei 11.079/2004)", artigos: [] }],
    porque: "importante, mas menos que atos e licitações",
  },
  {
    disc: "dir_administrativo",
    any: [
      "controle da administracao",
      "controle administrativo",
      "bens publicos",
      "desapropriacao",
      "intervencao do estado na propriedade",
    ],
    prior: 1.0,
    porque: "peso médio",
  },
  {
    disc: "dir_administrativo",
    any: ["historico", "evolucao historica"],
    prior: 0.6,
    porque: "baixo retorno (editorial)",
  },
  // ---------- Direito Penal ----------
  {
    disc: "dir_penal",
    any: [
      "crimes contra a administracao publica",
      "peculato",
      "corrupcao",
      "concussao",
      "prevaricacao",
    ],
    prior: 1.8,
    boost: { tribunais: 1.2, fiscal: 1.2 },
    leis: [
      {
        lei: CP,
        artigos: [
          "arts. 312 a 327 (crimes de funcionário público, ex.: peculato 312, concussão 316, corrupção passiva 317, prevaricação 319)",
          "art. 333 (corrupção ativa)",
        ],
      },
    ],
    porque: "tema favorito de várias bancas",
  },
  {
    disc: "dir_penal",
    any: ["crimes contra o patrimonio", "furto", "roubo", "estelionato", "extorsao"],
    prior: 1.7,
    boost: { policial: 1.2 },
    leis: [{ lei: CP, artigos: ["arts. 155 a 183 (furto 155, roubo 157, estelionato 171)"] }],
    porque: "cobrado em detalhes e em casos",
  },
  {
    disc: "dir_penal",
    any: ["crimes contra a pessoa", "homicidio", "lesao corporal"],
    prior: 1.6,
    boost: { policial: 1.2 },
    leis: [{ lei: CP, artigos: ["arts. 121 a 154 (homicídio 121, lesão corporal 129)"] }],
    porque: "base dos crimes mais comuns",
  },
  {
    disc: "dir_penal",
    any: ["aplicacao da lei penal", "lei penal no tempo", "lei penal no espaco"],
    prior: 1.4,
    leis: [{ lei: CP, artigos: ["arts. 1º a 12"] }],
    porque: "parte geral inicial, muito cobrada",
  },
  {
    disc: "dir_penal",
    any: [
      "teoria do crime",
      "fato tipico",
      "tipicidade",
      "ilicitude",
      "culpabilidade",
      "dolo",
      "culpa",
      "tentativa",
      "concurso de pessoas",
      "excludentes",
    ],
    prior: 1.6,
    leis: [
      {
        lei: CP,
        artigos: [
          "art. 13 (relação de causalidade)",
          "art. 14 (tentativa)",
          "art. 18 (dolo e culpa)",
          "arts. 23 a 25 (excludentes e legítima defesa)",
          "arts. 26 a 28 (culpabilidade)",
          "arts. 29 a 31 (concurso de pessoas)",
        ],
      },
    ],
    porque: "parte geral, essencial",
  },
  {
    disc: "dir_penal",
    any: ["aplicacao da pena", "dosimetria", "extincao da punibilidade", "prescricao"],
    prior: 1.3,
    leis: [
      {
        lei: CP,
        artigos: [
          "art. 59 (critérios)",
          "art. 68 (método trifásico)",
          "art. 107 (extinção da punibilidade)",
          "art. 109 (prescrição)",
        ],
      },
    ],
    porque: "prescrição e pena aparecem com frequência",
  },
  {
    disc: "dir_penal",
    any: [
      "lei de drogas",
      "estatuto do desarmamento",
      "maria da penha",
      "crimes hediondos",
      "abuso de autoridade",
      "tortura",
      "organizacao criminosa",
    ],
    prior: 1.4,
    boost: { policial: 1.3 },
    leis: [
      {
        lei: "Lei de Drogas (Lei 11.343/2006)",
        artigos: ["art. 28 (porte para consumo)", "art. 33 (tráfico)"],
      },
      { lei: "Estatuto do Desarmamento (Lei 10.826/2003)", artigos: ["arts. 12, 14 e 16"] },
      { lei: "Lei Maria da Penha (Lei 11.340/2006)", artigos: ["arts. 5º a 7º"] },
      { lei: "Crimes Hediondos (Lei 8.072/1990)", artigos: ["art. 1º (rol)"] },
    ],
    porque: "legislação especial pesa muito nas carreiras policiais",
  },
  {
    disc: "dir_penal",
    any: ["historico", "evolucao historica", "escolas penais"],
    prior: 0.6,
    porque: "baixo retorno (editorial)",
  },
  // ---------- Direito Processual Penal ----------
  {
    disc: "dir_processual_penal",
    any: [
      "prisao em flagrante",
      "prisao preventiva",
      "prisao temporaria",
      "prisoes",
      "medidas cautelares",
    ],
    prior: 1.7,
    boost: { policial: 1.2 },
    leis: [
      {
        lei: CPP,
        artigos: [
          "arts. 301 a 310 (flagrante)",
          "arts. 311 a 316 (preventiva)",
          "art. 319 (medidas cautelares diversas da prisão)",
        ],
      },
    ],
    porque: "tema mais cobrado do Processo Penal",
  },
  {
    disc: "dir_processual_penal",
    any: ["inquerito policial"],
    prior: 1.7,
    boost: { policial: 1.3 },
    leis: [{ lei: CPP, artigos: ["arts. 4º a 23"] }],
    porque: "essencial para carreiras policiais",
  },
  {
    disc: "dir_processual_penal",
    any: ["acao penal"],
    prior: 1.4,
    leis: [{ lei: CPP, artigos: ["arts. 24 a 62"] }],
    porque: "classificação e requisitos",
  },
  {
    disc: "dir_processual_penal",
    any: ["provas", "prova"],
    prior: 1.4,
    leis: [{ lei: CPP, artigos: ["arts. 155 a 250 (art. 157: provas ilícitas)"] }],
    porque: "cobrado em letra da lei e jurisprudência",
  },
  {
    disc: "dir_processual_penal",
    any: ["competencia"],
    prior: 1.3,
    leis: [{ lei: CPP, artigos: ["arts. 69 a 91"] }],
    porque: "regras de fixação",
  },
  {
    disc: "dir_processual_penal",
    any: ["tribunal do juri", "juri"],
    prior: 1.2,
    leis: [{ lei: CPP, artigos: ["arts. 406 a 497"] }],
    porque: "procedimento específico",
  },
  {
    disc: "dir_processual_penal",
    any: ["recursos"],
    prior: 1.0,
    leis: [{ lei: CPP, artigos: ["arts. 574 a 667"] }],
    porque: "peso médio",
  },
  // ---------- Português ----------
  {
    disc: "portugues",
    any: [
      "interpretacao de texto",
      "compreensao e interpretacao",
      "compreensao de texto",
      "tipologia textual",
      "generos textuais",
      "tipos e generos",
    ],
    prior: 1.9,
    porque: "maior peso na maioria das provas",
  },
  {
    disc: "portugues",
    any: ["concordancia", "regencia", "crase", "pontuacao", "colocacao pronominal"],
    prior: 1.5,
    porque: "gramática normativa mais cobrada",
  },
  {
    disc: "portugues",
    any: ["sintaxe", "morfologia", "classes de palavras", "emprego de"],
    prior: 1.3,
    porque: "base da gramática",
  },
  {
    disc: "portugues",
    any: ["ortografia", "acentuacao"],
    prior: 1.2,
    porque: "cobrança frequente, mas simples",
  },
  {
    disc: "portugues",
    any: ["reescrita", "redacao oficial", "correspondencia oficial"],
    prior: 1.4,
    boost: { administrativo: 1.2, tribunais: 1.2 },
    porque: "cobrado nas carreiras administrativas e de tribunais",
  },
  {
    disc: "portugues",
    any: ["semantica", "significacao das palavras", "figuras de linguagem"],
    prior: 1.0,
    porque: "peso médio",
  },
  {
    disc: "portugues",
    any: ["historia da lingua", "variacao linguistica", "literatura"],
    prior: 0.7,
    porque: "baixo retorno (editorial)",
  },
  // ---------- Matemática e Raciocínio Lógico ----------
  {
    disc: "matematica",
    any: ["razao e proporcao", "regra de tres", "porcentagem"],
    prior: 1.7,
    porque: "base de quase todas as provas de Matemática",
  },
  {
    disc: "matematica",
    any: ["juros", "matematica financeira"],
    prior: 1.4,
    boost: { fiscal: 1.3 },
    porque: "importante em carreiras fiscais",
  },
  {
    disc: "matematica",
    any: ["equacoes", "sistemas", "conjuntos", "probabilidade", "analise combinatoria"],
    prior: 1.3,
    porque: "peso médio-alto",
  },
  {
    disc: "matematica",
    any: ["progressoes", "funcoes", "geometria"],
    prior: 1.0,
    porque: "peso médio",
  },
  {
    disc: "matematica",
    any: ["trigonometria", "matrizes", "determinantes"],
    prior: 0.6,
    porque: "raramente cobrados em nível médio (editorial)",
  },
  {
    disc: "raciocinio_logico",
    any: [
      "proposicoes",
      "tabela verdade",
      "equivalencias",
      "negacao",
      "implicacao",
      "argumentacao",
      "silogismo",
      "diagramas logicos",
    ],
    prior: 1.7,
    porque: "núcleo do Raciocínio Lógico",
  },
  {
    disc: "raciocinio_logico",
    any: [
      "sequencias",
      "associacao logica",
      "verdades e mentiras",
      "analise combinatoria",
      "probabilidade",
    ],
    prior: 1.3,
    porque: "peso médio-alto",
  },
  // ---------- Informática ----------
  {
    disc: "informatica",
    any: ["seguranca da informacao", "malware", "phishing", "criptografia", "backup"],
    prior: 1.6,
    porque: "tema recorrente",
  },
  {
    disc: "informatica",
    any: ["redes", "internet", "navegadores", "correio eletronico"],
    prior: 1.4,
    porque: "tema recorrente",
  },
  {
    disc: "informatica",
    any: ["windows", "pacote office", "word", "excel", "libreoffice", "writer", "calc"],
    prior: 1.4,
    porque: "uso prático cobrado em detalhes",
  },
  {
    disc: "informatica",
    any: ["computacao em nuvem", "inteligencia artificial", "big data"],
    prior: 1.0,
    porque: "peso médio",
  },
  { disc: "informatica", any: ["hardware"], prior: 0.9, porque: "peso médio-baixo" },
  {
    disc: "informatica",
    any: ["historia da informatica"],
    prior: 0.5,
    porque: "baixo retorno (editorial)",
  },
  // ---------- Outras ----------
  {
    disc: "dir_tributario",
    any: ["sistema tributario nacional", "limitacoes ao poder de tributar", "tributo"],
    prior: 1.5,
    boost: { fiscal: 1.4 },
    leis: [
      {
        lei: "Código Tributário Nacional (Lei 5.172/1966)",
        artigos: [
          "art. 3º (conceito de tributo)",
          "art. 142 (lançamento)",
          "art. 156 (extinção do crédito)",
        ],
      },
      { lei: CF, artigos: ["art. 150 (limitações ao poder de tributar)"] },
    ],
    porque: "base para carreiras fiscais",
  },
  {
    disc: "afo",
    any: ["orcamento", "lei de responsabilidade fiscal", "ciclo orcamentario"],
    prior: 1.5,
    boost: { fiscal: 1.3 },
    leis: [
      {
        lei: "Lei de Responsabilidade Fiscal (LC 101/2000)",
        artigos: ["arts. 19 e 20 (limites de despesa com pessoal)"],
      },
    ],
    porque: "tema central de AFO",
  },
  {
    disc: "legislacao_institucional",
    any: ["lei de acesso a informacao"],
    prior: 1.2,
    leis: [
      {
        lei: "Lei de Acesso à Informação (Lei 12.527/2011)",
        artigos: ["art. 3º (diretrizes)", "art. 24 (graus de sigilo e prazos)"],
      },
    ],
    porque: "legislação transversal",
  },
  {
    disc: "legislacao_institucional",
    any: ["protecao de dados", "lgpd"],
    prior: 1.2,
    leis: [
      {
        lei: "LGPD (Lei 13.709/2018)",
        artigos: ["art. 5º (definições)", "art. 6º (princípios)", "art. 7º (bases legais)"],
      },
    ],
    porque: "legislação transversal em alta",
  },
  {
    disc: "atualidades",
    any: ["atualidades"],
    prior: 1.0,
    porque: "foque nos últimos 12 meses antes da prova (sem dados específicos)",
  },
];

export type Casamento = { prior: number; leis: LeiArtigos[]; porque: string[]; regras: number };

/** Junta as regras que casam com o tópico: o maior prior vale (sem multiplicar regras), com o reforço da carreira. */
export function casarTopico(
  disc: DisciplinaId,
  texto: string,
  carreira?: Carreira,
): Casamento | undefined {
  const t = norm(texto);
  const achadas = REGRAS.filter((r) => r.disc === disc && r.any.some((k) => t.includes(k)));
  if (achadas.length === 0) return undefined;
  let melhor = 0;
  const leis: LeiArtigos[] = [];
  const porque: string[] = [];
  for (const r of achadas) {
    const p = r.prior * (carreira ? (r.boost?.[carreira] ?? 1) : 1);
    melhor = Math.max(melhor, p);
    for (const l of r.leis ?? [])
      if (!leis.some((x) => x.lei === l.lei && x.artigos.join() === l.artigos.join())) leis.push(l);
    if (!porque.includes(r.porque)) porque.push(r.porque);
  }
  return { prior: Math.round(melhor * 100) / 100, leis, porque, regras: achadas.length };
}

/** Leis e artigos-chave relacionados a um assunto (para a Clara indicar o que ler na lei seca). */
export function artigosDoTopico(disc: DisciplinaId, texto: string): LeiArtigos[] {
  return casarTopico(disc, texto)?.leis ?? [];
}
