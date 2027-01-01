/**
 * Leitor do conteúdo programático de um edital (texto colado pelo aluno ou extraído de uma página).
 * Reconhece disciplinas (por dicionário e por aparência de título), tópicos numerados ("1", "1.1"), marcadores,
 * número de questões e peso; e metadados (banca, data da prova, cargo). Heurístico: sempre devolve `avisos` quando a leitura é incerta.
 */
import { detectBanca } from "./bancas";
import { norm, validIso } from "./text";
import type { Disciplina, DisciplinaId, ParsedEdital, Topico } from "./types";

type Entrada = { id: DisciplinaId; nome: string; aliases: string[] };

const DICIONARIO: Entrada[] = [
  {
    id: "portugues",
    nome: "Língua Portuguesa",
    aliases: [
      "lingua portuguesa",
      "portugues",
      "interpretacao de texto",
      "compreensao e interpretacao de texto",
      "redacao oficial",
    ],
  },
  {
    id: "matematica",
    nome: "Matemática",
    aliases: ["matematica", "matematica financeira", "matematica basica"],
  },
  {
    id: "raciocinio_logico",
    nome: "Raciocínio Lógico",
    aliases: ["raciocinio logico", "raciocinio logico matematico", "logica"],
  },
  {
    id: "informatica",
    nome: "Informática",
    aliases: [
      "informatica",
      "nocoes de informatica",
      "tecnologia da informacao",
      "conhecimentos de informatica",
    ],
  },
  { id: "dir_constitucional", nome: "Direito Constitucional", aliases: ["direito constitucional"] },
  { id: "dir_administrativo", nome: "Direito Administrativo", aliases: ["direito administrativo"] },
  { id: "dir_penal", nome: "Direito Penal", aliases: ["direito penal", "direito penal militar"] },
  {
    id: "dir_processual_penal",
    nome: "Direito Processual Penal",
    aliases: ["direito processual penal", "processo penal"],
  },
  { id: "dir_civil", nome: "Direito Civil", aliases: ["direito civil"] },
  {
    id: "dir_processual_civil",
    nome: "Direito Processual Civil",
    aliases: ["direito processual civil", "processo civil"],
  },
  {
    id: "dir_tributario",
    nome: "Direito Tributário",
    aliases: ["direito tributario", "legislacao tributaria"],
  },
  {
    id: "dir_trabalho",
    nome: "Direito do Trabalho",
    aliases: ["direito do trabalho", "legislacao trabalhista"],
  },
  {
    id: "dir_empresarial",
    nome: "Direito Empresarial",
    aliases: ["direito empresarial", "direito comercial"],
  },
  {
    id: "dir_previdenciario",
    nome: "Direito Previdenciário",
    aliases: ["direito previdenciario", "legislacao previdenciaria", "seguridade social"],
  },
  {
    id: "dir_eleitoral",
    nome: "Direito Eleitoral",
    aliases: ["direito eleitoral", "legislacao eleitoral"],
  },
  {
    id: "dir_ambiental",
    nome: "Direito Ambiental",
    aliases: ["direito ambiental", "legislacao ambiental"],
  },
  { id: "dir_humanos", nome: "Direitos Humanos", aliases: ["direitos humanos"] },
  {
    id: "legislacao_especial",
    nome: "Legislação Penal Especial",
    aliases: ["legislacao penal especial", "legislacao especial", "legislacao extravagante"],
  },
  {
    id: "legislacao_institucional",
    nome: "Legislação Institucional",
    aliases: [
      "legislacao institucional",
      "legislacao especifica",
      "legislacao aplicada",
      "estatuto dos servidores",
    ],
  },
  {
    id: "admin_publica",
    nome: "Administração Pública",
    aliases: ["administracao publica", "administracao geral", "administracao"],
  },
  {
    id: "afo",
    nome: "Administração Financeira e Orçamentária",
    aliases: [
      "administracao financeira e orcamentaria",
      "afo",
      "orcamento publico",
      "direito financeiro",
    ],
  },
  {
    id: "contabilidade",
    nome: "Contabilidade",
    aliases: ["contabilidade", "contabilidade geral", "contabilidade publica"],
  },
  { id: "economia", nome: "Economia", aliases: ["economia", "nocoes de economia"] },
  { id: "estatistica", nome: "Estatística", aliases: ["estatistica"] },
  {
    id: "atualidades",
    nome: "Atualidades",
    aliases: ["atualidades", "realidade brasileira", "conhecimentos sobre o brasil"],
  },
  { id: "ingles", nome: "Inglês", aliases: ["ingles", "lingua inglesa"] },
  {
    id: "pedagogia",
    nome: "Conhecimentos Pedagógicos",
    aliases: ["conhecimentos pedagogicos", "pedagogia", "didatica", "legislacao educacional"],
  },
  {
    id: "saude_publica",
    nome: "Saúde Pública",
    aliases: ["saude publica", "sus", "legislacao do sus", "politicas de saude"],
  },
  {
    id: "etica",
    nome: "Ética no Serviço Público",
    aliases: ["etica no servico publico", "etica profissional", "etica"],
  },
  { id: "criminologia", nome: "Criminologia", aliases: ["criminologia"] },
  { id: "medicina_legal", nome: "Medicina Legal", aliases: ["medicina legal"] },
  { id: "arquivologia", nome: "Arquivologia", aliases: ["arquivologia"] },
  {
    id: "conhecimentos_gerais",
    nome: "Conhecimentos Gerais",
    aliases: ["conhecimentos gerais", "conhecimentos basicos"],
  },
  {
    id: "especificos",
    nome: "Conhecimentos Específicos",
    aliases: ["conhecimentos especificos", "conhecimentos tecnicos", "conteudo especifico"],
  },
];

const FLAT = DICIONARIO.flatMap((e) =>
  e.aliases.map((alias) => ({ alias, id: e.id, nome: e.nome })),
).sort((a, b) => b.alias.length - a.alias.length);
const PREFIXOS = /^(nocoes de|nocao de|nocoes basicas de|conhecimentos de|conhecimentos sobre)\s+/;

/** Procura a disciplina conhecida no começo do texto (ignora "Noções de" e variações). */
export function matchDisciplina(raw: string): { id: DisciplinaId; nome: string } | undefined {
  const n = norm(raw).replace(PREFIXOS, "");
  for (const f of FLAT)
    if (n === f.alias || n.startsWith(`${f.alias} `)) return { id: f.id, nome: f.nome };
  return undefined;
}

const MINUSCULAS = new Set([
  "de",
  "da",
  "do",
  "das",
  "dos",
  "e",
  "em",
  "para",
  "a",
  "o",
  "no",
  "na",
]);
export function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && MINUSCULAS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

const NUMERADO = /^\s*(\d{1,2}(?:\.\d{1,2}){0,2})[.)\-–]?\s+(\S.*)$/;
const MARCADOR = /^\s*(?:[-•*–]|[a-z]\))\s+(\S.*)$/;

function proporcaoMaiuscula(s: string): number {
  const letras = s.replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (!letras.length) return 0;
  return letras.replace(/[^A-ZÀ-Þ]/g, "").length / letras.length;
}

export function extrairQuestoesPeso(t: string): { questoes?: number; peso?: number } {
  const out: { questoes?: number; peso?: number } = {};
  const q = /(\d{1,3})\s*quest(?:ões|oes|ão|ao)\b/i.exec(t);
  if (q) out.questoes = Number(q[1]);
  const p = /\bpeso\s*[:\-]?\s*(\d+(?:[.,]\d+)?)/i.exec(t);
  if (p) out.peso = Number((p[1] as string).replace(",", "."));
  return out;
}

export type Cabecalho = { nome: string; id: DisciplinaId; questoes?: number; peso?: number };

/** Esta linha é título de disciplina? (e, se tiver, quantas questões e que peso). */
export function detectarCabecalho(linha: string): Cabecalho | null {
  const t = linha.trim();
  if (t.length < 4 || t.length > 100 || NUMERADO.test(t) || MARCADOR.test(t)) return null;
  const extra = extrairQuestoesPeso(t);
  const prefixo = /^(disciplina|mat[eé]ria)\s*[:\-–]\s*/i.test(t);
  const core = t
    .replace(/\(.*?\)/g, " ")
    .replace(/\b\d+\s*quest(?:ões|oes|ão|ao)\b/gi, " ")
    .replace(/\bpeso\s*[:\-]?\s*\d+(?:[.,]\d+)?/gi, " ")
    .replace(/^(disciplina|mat[eé]ria)\s*[:\-–]\s*/i, "")
    .replace(/[:：\-–—\s]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (core.length < 4) return null;
  const conhecida = matchDisciplina(core);
  const palavras = core.split(" ").length;
  const maiuscula = proporcaoMaiuscula(core) >= 0.7 && palavras <= 8;
  const curtaConhecida =
    conhecida !== undefined && palavras <= 7 && !/[.;]$/.test(t.replace(/[)\s]+$/, ""));
  if (!prefixo && !maiuscula && !curtaConhecida) return null;
  return {
    nome: conhecida ? conhecida.nome : titleCase(core),
    id: conhecida?.id ?? "outras",
    ...extra,
  };
}

/** "DIREITO PENAL: 1 Aplicação da lei penal. 2 Crimes..." (título e conteúdo na mesma linha): separa o título do resto. */
export function cabecalhoComConteudo(linha: string): { cab: Cabecalho; resto: string } | null {
  const m = /^([^:]{4,70}):\s+(\S.*)$/.exec(linha.trim());
  if (!m) return null;
  const cab = detectarCabecalho(m[1] as string);
  // Só vale se o título for uma disciplina CONHECIDA: evita confundir "CARGO: ..." ou "BANCA: ..." com disciplina.
  return cab && cab.id !== "outras" ? { cab, resto: m[2] as string } : null;
}

/** "1 Princípios. 2 Direitos. 3 Poderes." (tudo em um parágrafo) → itens, se a numeração for 1, 2, 3... em sequência. */
export function dividirNumeradoEmLinha(texto: string): { indice: string; texto: string }[] | null {
  const marcas: { num: number; ini: number; fim: number }[] = [];
  let esperado = 1;
  for (const m of texto.matchAll(/(?:^|[\s.;:])(\d{1,2})(?:\s*[.)-]\s*|\s+)(?=[A-ZÀ-Ú])/g)) {
    if (Number(m[1]) !== esperado) continue;
    const ini = m.index + m[0].indexOf(m[1] as string);
    marcas.push({ num: esperado, ini, fim: m.index + m[0].length });
    esperado++;
  }
  if (marcas.length < 3) return null;
  return marcas.map((m, i) => ({
    indice: String(m.num),
    texto: texto
      .slice(m.fim, marcas[i + 1]?.ini ?? texto.length)
      .replace(/[\s;.]+$/, "")
      .trim(),
  }));
}

function dividirLongo(t: {
  indice: string;
  texto: string;
  nivel: 1 | 2;
}): { indice: string; texto: string; nivel: 1 | 2 }[] {
  const partes = t.texto
    .split(";")
    .map((p) => p.trim())
    .filter((p) => p.length >= 6);
  if (t.texto.length <= 140 || partes.length < 3) return [t];
  return partes.map((p, k) => ({
    indice: t.indice ? `${t.indice}.${k + 1}` : "",
    texto: p.replace(/[.]+$/, ""),
    nivel: 2 as const,
  }));
}

export function extrairTopicos(linhas: string[], di: number): Topico[] {
  const brutos: { indice: string; texto: string; nivel: 1 | 2 }[] = [];
  const numeradas = linhas.filter((l) => NUMERADO.test(l)).length;
  if (numeradas >= 2) {
    for (const l of linhas) {
      const n = NUMERADO.exec(l);
      const m = MARCADOR.exec(l);
      const ultimo = brutos[brutos.length - 1];
      if (n)
        brutos.push({
          indice: n[1] as string,
          texto: (n[2] as string).trim(),
          nivel: (n[1] as string).includes(".") ? 2 : 1,
        });
      else if (m) brutos.push({ indice: "", texto: (m[1] as string).trim(), nivel: 2 });
      else if (ultimo && !/[.;:]$/.test(ultimo.texto)) ultimo.texto = `${ultimo.texto} ${l}`;
      else if (l.length >= 12) brutos.push({ indice: "", texto: l, nivel: 1 });
    }
  } else {
    const junto = linhas.join(" ");
    const emLinha = dividirNumeradoEmLinha(junto);
    if (emLinha) for (const it of emLinha) brutos.push({ ...it, nivel: 1 });
    else {
      const marcadores = linhas.filter((l) => MARCADOR.test(l));
      const fontes =
        marcadores.length >= 2
          ? marcadores.map((l) => (MARCADOR.exec(l)?.[1] as string).trim())
          : junto.split(/;|\.\s+(?=[A-ZÀ-Ú])/);
      for (const s of fontes) {
        const texto = s.replace(/[\s.;]+$/, "").trim();
        if (texto.length >= 8) brutos.push({ indice: "", texto, nivel: 1 });
      }
    }
  }
  const finais = brutos.filter((b) => b.texto.length >= 4).flatMap(dividirLongo);
  return finais.map((b, ti) => ({
    chave: `d${di}t${ti}`,
    texto: b.texto,
    indice: b.indice,
    nivel: b.nivel,
  }));
}

const MESES = [
  "janeiro",
  "fevereiro",
  "marco",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/** Todas as datas do texto (dd/mm/aaaa e "10 de março de 2027") com a posição onde aparecem. */
export function datasNoTexto(texto: string): { iso: string; indice: number }[] {
  const out: { iso: string; indice: number }[] = [];
  for (const m of texto.matchAll(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g)) {
    const iso = validIso(Number(m[3]), Number(m[2]), Number(m[1]));
    if (iso) out.push({ iso, indice: m.index });
  }
  for (const m of texto.matchAll(/\b(\d{1,2})\s+de\s+([A-Za-zçÇãÃéÉ]+)\s+de\s+(\d{4})\b/gi)) {
    const mes = MESES.indexOf(norm(m[2] as string)) + 1;
    const iso = mes > 0 ? validIso(Number(m[3]), mes, Number(m[1])) : undefined;
    if (iso) out.push({ iso, indice: m.index });
  }
  return out.sort((a, b) => a.indice - b.indice);
}

/** Só devolve a data se ela aparecer logo depois da palavra "prova" (nunca adivinha). */
export function extrairDataProva(texto: string): string | undefined {
  const datas = datasNoTexto(texto);
  for (const m of texto.matchAll(/\bprovas?\b/gi)) {
    const d = datas.find((x) => x.indice >= m.index && x.indice - m.index <= 80);
    if (d) return d.iso;
  }
  return undefined;
}

export function parseEdital(entrada: string): ParsedEdital {
  const LIMITE = 120_000;
  const avisos: string[] = [];
  if (entrada.length > LIMITE) avisos.push("O texto era muito longo; analisei só o começo dele.");
  const texto = entrada.replace(/\r/g, "").slice(0, LIMITE);
  const linhas = texto
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const blocos: { cab: Cabecalho; linhas: string[] }[] = [];
  for (const l of linhas) {
    const comConteudo = cabecalhoComConteudo(l);
    if (comConteudo) {
      blocos.push({ cab: comConteudo.cab, linhas: [comConteudo.resto] });
      continue;
    }
    const cab = detectarCabecalho(l);
    if (cab) blocos.push({ cab, linhas: [] });
    else blocos[blocos.length - 1]?.linhas.push(l);
  }

  const disciplinas: Disciplina[] = [];
  for (const b of blocos) {
    const topicos = extrairTopicos(b.linhas, disciplinas.length);
    if (topicos.length === 0) continue; // título sem conteúdo embaixo: provavelmente não era disciplina
    disciplinas.push({
      nome: b.cab.nome,
      id: b.cab.id,
      questoes: b.cab.questoes,
      peso: b.cab.peso,
      topicos,
    });
  }

  if (disciplinas.length === 0)
    avisos.push(
      "Não consegui identificar disciplinas e tópicos. Cole o texto do conteúdo programático, com o nome de cada disciplina em uma linha.",
    );
  const totalTopicos = disciplinas.reduce((n, d) => n + d.topicos.length, 0);
  if (disciplinas.length > 0 && totalTopicos < 5)
    avisos.push("Encontrei poucos tópicos; talvez o texto esteja incompleto.");

  const cargo = /\bcargo\s*[:\-–]\s*([^\n.;]{3,80})/i.exec(texto)?.[1]?.trim();
  return {
    disciplinas,
    meta: { banca: detectBanca(texto), dataProva: extrairDataProva(texto), cargo },
    totalTopicos,
    avisos,
  };
}
