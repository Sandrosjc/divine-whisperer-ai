/**
 * Tipos compartilhados do módulo Editais Abertos & Método 80/20.
 * Nada aqui faz rede nem acessa banco: são só contratos de dados.
 */
export const UFS = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
] as const;
export type UF = (typeof UFS)[number];

export type Nivel = "fundamental" | "medio" | "superior";
export const NIVEIS: readonly Nivel[] = ["fundamental", "medio", "superior"];

export type Carreira =
  "policial" | "fiscal" | "tribunais" | "administrativo" | "saude" | "educacao" | "outros";
export const CARREIRAS: readonly Carreira[] = [
  "policial",
  "fiscal",
  "tribunais",
  "administrativo",
  "saude",
  "educacao",
  "outros",
];

export type BancaId =
  | "cebraspe"
  | "fgv"
  | "fcc"
  | "vunesp"
  | "cesgranrio"
  | "aocp"
  | "ibfc"
  | "quadrix"
  | "consulplan"
  | "idecan";

/** Nível qualitativo (nunca um percentual inventado). */
export type Grau = "alto" | "medio" | "baixo";

export type Relevancia = "alta" | "media" | "baixa";

export type Edital = {
  id: string;
  titulo: string;
  link: string;
  fonte: string;
  carreira: Carreira;
  uf?: UF | "BR" | undefined;
  nivel: Nivel[];
  banca?: BancaId | undefined;
  orgao?: string | undefined;
  /** Data de publicação em AAAA-MM-DD, quando o feed informa. */
  publicadoEm?: string | undefined;
  resumo?: string | undefined;
};

export type DisciplinaId =
  | "portugues"
  | "matematica"
  | "raciocinio_logico"
  | "informatica"
  | "dir_constitucional"
  | "dir_administrativo"
  | "dir_penal"
  | "dir_processual_penal"
  | "dir_civil"
  | "dir_processual_civil"
  | "dir_tributario"
  | "dir_trabalho"
  | "dir_empresarial"
  | "dir_previdenciario"
  | "dir_eleitoral"
  | "dir_ambiental"
  | "dir_humanos"
  | "legislacao_especial"
  | "legislacao_institucional"
  | "admin_publica"
  | "afo"
  | "contabilidade"
  | "economia"
  | "estatistica"
  | "atualidades"
  | "ingles"
  | "pedagogia"
  | "saude_publica"
  | "etica"
  | "criminologia"
  | "medicina_legal"
  | "arquivologia"
  | "conhecimentos_gerais"
  | "especificos"
  | "outras";

export type Topico = {
  /** Chave única dentro do edital (ex.: "d0t3"). */
  chave: string;
  texto: string;
  /** Numeração original ("2", "2.1"), quando existe. */
  indice: string;
  nivel: 1 | 2;
};

export type Disciplina = {
  nome: string;
  id: DisciplinaId;
  questoes?: number | undefined;
  peso?: number | undefined;
  topicos: Topico[];
};

export type ParsedEdital = {
  disciplinas: Disciplina[];
  meta: { banca?: BancaId | undefined; dataProva?: string | undefined; cargo?: string | undefined };
  totalTopicos: number;
  avisos: string[];
};
