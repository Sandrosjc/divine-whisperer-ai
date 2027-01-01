/**
 * Raio-X das bancas examinadoras.
 *
 * HONESTIDADE DE DADOS: os perfis abaixo são TENDÊNCIAS QUALITATIVAS (editoriais), não estatísticas oficiais.
 * Não existe aqui nenhuma porcentagem inventada. Quando o time carregar estatísticas reais (BancaStats, contadas de provas
 * anteriores), `perfilComEstatisticas` substitui o julgamento editorial por números verdadeiros.
 */
import { norm } from "./text";
import type { BancaId, Grau } from "./types";

export type BancaProfile = {
  id: BancaId;
  nome: string;
  aliases: string[];
  /** Como a prova costuma ser montada. */
  formato: string;
  foco: { leiSeca: Grau; doutrina: Grau; jurisprudencia: Grau };
  pegadinhas: string[];
  estrategia: string[];
  /** De onde vem a informação: "editorial" (julgamento) ou "estatistica" (contagem real de questões). */
  fonte: "editorial" | "estatistica";
  /** Quantidade de questões analisadas, quando a fonte é estatística. */
  amostra?: number | undefined;
  aviso: string;
};

export const AVISO_EDITORIAL =
  "Tendências gerais observadas por professores e alunos; não são estatísticas oficiais. Confirme nas últimas provas da banca para o seu cargo.";

const PERFIS: Record<
  BancaId,
  Omit<BancaProfile, "aliases" | "id" | "fonte" | "aviso" | "amostra"> & { aliases: string[] }
> = {
  cebraspe: {
    nome: "Cebraspe (antigo Cespe/UnB)",
    aliases: ["cebraspe", "cespe", "cespe unb", "cespe cebraspe"],
    formato:
      "Em muitas provas, itens para julgar como Certo ou Errado; em várias delas, cada item errado anula um certo. Algumas provas usam múltipla escolha.",
    foco: { leiSeca: "alto", doutrina: "medio", jurisprudencia: "alto" },
    pegadinhas: [
      "Palavras absolutas (sempre, nunca, somente, exclusivamente, todos) que tornam o item errado.",
      "Troca sutil de uma palavra do texto da lei (por exemplo, 'pode' por 'deve').",
      "Inversão de quem pratica o ato ou de quem tem a competência.",
      "Prazo, quórum ou número alterado em relação à lei.",
      "Item coerente com a doutrina, mas contrário à jurisprudência atual do STF ou do STJ.",
    ],
    estrategia: [
      "Treine julgar item por item, justificando por que está certo ou errado.",
      "Em provas com penalidade por erro, não marque itens sem base.",
      "Leia a lei seca prestando atenção às palavras que restringem ou ampliam o sentido.",
    ],
  },
  fgv: {
    nome: "FGV",
    aliases: ["fgv", "fgv conhecimento", "fundacao getulio vargas"],
    formato: "Múltipla escolha, com enunciados frequentemente longos e contextualizados.",
    foco: { leiSeca: "alto", doutrina: "medio", jurisprudencia: "alto" },
    pegadinhas: [
      "Caso concreto longo em que é preciso aplicar a regra, e não apenas lembrar dela.",
      "Alternativas muito parecidas, diferindo em um detalhe.",
      "Jurisprudência recente cobrada junto com a letra da lei.",
      "Enunciado que mistura mais de uma disciplina ou mais de um instituto.",
    ],
    estrategia: [
      "Resolva muitas questões de caso concreto e treine leitura rápida de enunciados longos.",
      "Acompanhe os informativos de jurisprudência do STF e do STJ.",
    ],
  },
  fcc: {
    nome: "FCC",
    aliases: ["fcc", "fundacao carlos chagas"],
    formato: "Múltipla escolha, com cobrança muito próxima da letra da lei.",
    foco: { leiSeca: "alto", doutrina: "baixo", jurisprudencia: "medio" },
    pegadinhas: [
      "Alternativa com uma palavra trocada em relação ao texto da lei.",
      "Enunciados do tipo 'assinale a incorreta', que exigem atenção ao comando.",
      "Detalhes de prazos, números e competências.",
    ],
    estrategia: [
      "Leia a lei seca mais de uma vez e resolva muitas questões da própria banca.",
      "Faça resumos comparando prazos, quóruns e competências.",
    ],
  },
  vunesp: {
    nome: "Vunesp",
    aliases: ["vunesp", "fundacao vunesp"],
    formato: "Múltipla escolha, com enunciados em geral diretos.",
    foco: { leiSeca: "alto", doutrina: "medio", jurisprudencia: "medio" },
    pegadinhas: [
      "Alternativas que alteram um detalhe do texto legal.",
      "Interpretação de texto com alternativas muito próximas.",
    ],
    estrategia: [
      "Resolva questões anteriores da banca para o mesmo órgão, pois o padrão se repete.",
      "Dê atenção à interpretação de texto, que costuma ter bom peso em Português.",
    ],
  },
  cesgranrio: {
    nome: "Cesgranrio",
    aliases: ["cesgranrio", "fundacao cesgranrio"],
    formato:
      "Múltipla escolha, comum em bancos e estatais, combinando conhecimentos específicos e raciocínio.",
    foco: { leiSeca: "medio", doutrina: "medio", jurisprudencia: "medio" },
    pegadinhas: [
      "Questões contextualizadas que pedem raciocínio e não apenas memória.",
      "Alternativas com conceitos parecidos na área específica do cargo.",
    ],
    estrategia: [
      "Dê peso aos conhecimentos específicos do cargo e treine raciocínio com questões da banca.",
    ],
  },
  aocp: {
    nome: "Instituto AOCP",
    aliases: ["aocp", "instituto aocp"],
    formato: "Múltipla escolha, com boa presença de lei seca e textos.",
    foco: { leiSeca: "alto", doutrina: "medio", jurisprudencia: "medio" },
    pegadinhas: [
      "Troca de palavras em trechos da lei.",
      "Alternativas com generalizações ('sempre', 'nunca').",
    ],
    estrategia: ["Priorize a letra da lei e resolva as últimas provas da banca para o seu cargo."],
  },
  ibfc: {
    nome: "IBFC",
    aliases: ["ibfc"],
    formato: "",
    foco: { leiSeca: "medio", doutrina: "medio", jurisprudencia: "medio" },
    pegadinhas: [],
    estrategia: [],
  },
  quadrix: {
    nome: "Instituto Quadrix",
    aliases: ["quadrix", "instituto quadrix"],
    formato: "",
    foco: { leiSeca: "medio", doutrina: "medio", jurisprudencia: "medio" },
    pegadinhas: [],
    estrategia: [],
  },
  consulplan: {
    nome: "Instituto Consulplan",
    aliases: ["consulplan", "instituto consulplan"],
    formato: "",
    foco: { leiSeca: "medio", doutrina: "medio", jurisprudencia: "medio" },
    pegadinhas: [],
    estrategia: [],
  },
  idecan: {
    nome: "Idecan",
    aliases: ["idecan"],
    formato: "",
    foco: { leiSeca: "medio", doutrina: "medio", jurisprudencia: "medio" },
    pegadinhas: [],
    estrategia: [],
  },
};

export const BANCAS: BancaId[] = Object.keys(PERFIS) as BancaId[];

const AVISO_GENERICO =
  "Ainda não há perfil detalhado desta banca. Estude a letra da lei e resolva as últimas provas dela para o seu cargo.";

/** Procura o nome (ou apelido) de uma banca no texto. Casa palavra inteira, sem confundir com trechos de outras palavras. */
export function detectBanca(text: string): BancaId | undefined {
  const t = ` ${norm(text)} `;
  let best: { id: BancaId; at: number } | undefined;
  for (const id of BANCAS) {
    for (const alias of PERFIS[id].aliases) {
      const at = t.indexOf(` ${alias} `);
      if (at >= 0 && (!best || at < best.at)) best = { id, at };
    }
  }
  return best?.id;
}

export function perfilBanca(id: BancaId): BancaProfile {
  const p = PERFIS[id];
  const detalhado = p.pegadinhas.length > 0;
  return { ...p, id, fonte: "editorial", aviso: detalhado ? AVISO_EDITORIAL : AVISO_GENERICO };
}

/** Contagem real de questões por origem, feita pelo time a partir de provas anteriores da banca. */
export type BancaStats = {
  banca: BancaId;
  /** Número de questões analisadas. */
  amostra: number;
  /** Fração (0 a 1) das questões que cobraram letra da lei, doutrina e jurisprudência. */
  leiSeca?: number | undefined;
  doutrina?: number | undefined;
  jurisprudencia?: number | undefined;
};

const grauDe = (fracao: number): Grau =>
  fracao >= 0.5 ? "alto" : fracao >= 0.25 ? "medio" : "baixo";

/** Troca o julgamento editorial por números reais, quando existirem. Sem amostra suficiente (menos de 30), mantém o editorial. */
export function perfilComEstatisticas(
  perfil: BancaProfile,
  stats: BancaStats | undefined,
): BancaProfile {
  if (!stats || stats.banca !== perfil.id || stats.amostra < 30) return perfil;
  const foco = { ...perfil.foco };
  if (stats.leiSeca !== undefined) foco.leiSeca = grauDe(stats.leiSeca);
  if (stats.doutrina !== undefined) foco.doutrina = grauDe(stats.doutrina);
  if (stats.jurisprudencia !== undefined) foco.jurisprudencia = grauDe(stats.jurisprudencia);
  return {
    ...perfil,
    foco,
    fonte: "estatistica",
    amostra: stats.amostra,
    aviso: `Baseado em ${stats.amostra} questões analisadas de provas anteriores desta banca.`,
  };
}

const GRAU: Record<Grau, string> = { alto: "alto", medio: "médio", baixo: "baixo" };

/** Texto curto e simples do raio-X, pronto para a Clara apresentar. */
export function raioXTexto(perfil: BancaProfile): string {
  const linhas = [`Banca: ${perfil.nome}`];
  if (perfil.formato) linhas.push(`Formato: ${perfil.formato}`);
  linhas.push(
    `Foco: letra da lei ${GRAU[perfil.foco.leiSeca]}, doutrina ${GRAU[perfil.foco.doutrina]}, jurisprudência (STF/STJ) ${GRAU[perfil.foco.jurisprudencia]}.`,
  );
  if (perfil.pegadinhas.length)
    linhas.push(`Pegadinhas clássicas: ${perfil.pegadinhas.map((p) => `- ${p}`).join(" ")}`);
  if (perfil.estrategia.length)
    linhas.push(
      `Como estudar para esta banca: ${perfil.estrategia.map((p) => `- ${p}`).join(" ")}`,
    );
  linhas.push(`Atenção: ${perfil.aviso}`);
  return linhas.join("\n");
}
