/**
 * Cola entre o módulo de editais e a conversa: entende o que o aluno pediu, roda a análise (sem IA) e monta um bloco curto
 * de contexto para a Clara, mais o registro (ficha) para a memória do aluno. Roda DEPOIS da cota e do orçamento diário.
 */
import { detectBanca, perfilBanca, raioXTexto } from "./bancas";
import {
  detectNivel,
  detectUF,
  filtrarEditais,
  loadFeedSources,
  obterEditais,
  type EditalFiltro,
  type FeedSource,
} from "./feeds";
import { extrairDataProva, parseEdital } from "./parser";
 import { analisar8020, type Fraqueza, type Pareto, type PrioridadeTopico } from "./relevance";
import { explicarFalha, safeFetchText } from "./safe-fetch";
import { htmlToText, norm, truncate } from "./text";
import type { BancaId, Carreira, UF } from "./types";
import { UFS } from "./types";
import type { Registro } from "../memory.server";
import { gerarPlano, planoSemanal, proximosDias, type TopicoPlano } from "../planoAtaque";

export type Intencao =
  | { tipo: "edital_texto" }
  | { tipo: "link"; urls: string[] }
  | { tipo: "abertos"; filtro: EditalFiltro }
  | { tipo: "raiox"; banca: BancaId }
  | { tipo: "plano" };

const CARREIRA_MSG: [Carreira, RegExp][] = [
  [
    "policial",
    /\b(policia|pm|pf|prf|pc|bombeiros?|guarda municipal|guarda civil|penitenciario|policial)\b/,
  ],
  ["fiscal", /\b(fiscal|auditor|sefaz|receita|tributario|tributaria|fazendario)\b/],
  [
    "tribunais",
    /\b(tribunal|tribunais|tj|trt|trf|tre|ministerio publico|defensoria|justica|judiciario)\b/,
  ],
  ["saude", /\b(saude|enfermeiro|enfermagem|medico|hospital|sus)\b/],
  ["educacao", /\b(professor|educacao|escola|pedagogo|magisterio)\b/],
  ["administrativo", /\b(administrativo|prefeitura|camara|assembleia|inss)\b/],
];

/** Carreira citada em texto livre do aluno ("concursos de polícia"). */
export function carreiraDaMensagem(texto: string): Carreira | undefined {
  const t = norm(texto);
  return CARREIRA_MSG.find(([, re]) => re.test(t))?.[0];
}

function ufDaMensagem(texto: string): UF | undefined {
  const m = new RegExp(`\\b(?:em|no|na|do|da|de|para)\\s+(${UFS.join("|")})\\b`, "i").exec(texto);
  if (m) return (m[1] as string).toUpperCase() as UF;
  const d = detectUF(texto);
  return d && d !== "BR" ? d : undefined;
}

export function extrairHoras(texto: string): number | undefined {
  const h = /(\d+(?:[.,]\d+)?)\s*(?:h|hs|horas?)\b(?:\s*e\s*(\d{1,2})\s*(?:min\w*)?)?/i.exec(texto);
  if (h) {
    const horas = Number((h[1] as string).replace(",", ".")) + (h[2] ? Number(h[2]) / 60 : 0);
    if (horas >= 0.5 && horas <= 12) return Math.round(horas * 100) / 100;
  }
  const m = /(\d{2,3})\s*min(?:utos)?\b/i.exec(texto);
  if (m) {
    const horas = Number(m[1]) / 60;
    if (horas >= 0.5 && horas <= 12) return Math.round(horas * 100) / 100;
  }
  return undefined;
}

const URL_RE = /https?:\/\/[^\s<>"')]+/gi;
export const urlsDaMensagem = (t: string): string[] =>
  [...new Set((t.match(URL_RE) ?? []).map((u) => u.replace(/[.,;:!?]+$/, "")))].slice(0, 2);

export function detectarIntencao(mensagem: string): Intencao | null {
  const t = norm(mensagem);
  const urls = urlsDaMensagem(mensagem);
  const temMarcaEdital =
    /\b(conteudo programatico|conteudo do edital|disciplinas?|lingua portuguesa|direito constitucional|direito administrativo|conhecimentos (basicos|especificos|gerais))\b/.test(
      t,
    );
  if (mensagem.length >= 250 && temMarcaEdital && urls.length === 0)
    return { tipo: "edital_texto" };
  if (urls.length > 0 && /\b(edital|concurso|conteudo programatico|inscricoes)\b/.test(t))
    return { tipo: "link", urls };
  const banca = detectBanca(mensagem);
  if (
    banca &&
    /\b(raio x|perfil da banca|como a banca|como a .* cobra|pegadinhas?|estilo da banca|o que a banca|como (e|eh) a prova)\b/.test(
      t,
    )
  )
    return { tipo: "raiox", banca };
  if (
    /\b(concursos? abertos?|editais? abertos?|quais concursos|tem concurso|vagas? abertas?|concursos? (para|de|em) )/.test(
      t,
    )
  ) {
    const filtro: EditalFiltro = { limite: 8 };
    const uf = ufDaMensagem(mensagem);
    const nivel = detectNivel(mensagem)[0];
    const carreira = carreiraDaMensagem(mensagem);
    if (uf) filtro.uf = uf;
    if (nivel) filtro.nivel = nivel;
    if (carreira) filtro.carreira = carreira;
    if (banca) filtro.banca = banca;
    return { tipo: "abertos", filtro };
  }
  if (
    /\b(cronograma|plano de (estudo|estudos|ataque)|quantas horas|organizar (meus )?estudos)\b/.test(
      t,
    )
  )
    return { tipo: "plano" };
  return null;
}

// ---------------- montagem do contexto ----------------
export type PerfilEstudo = {
  exam_date?: string | null;
  daily_minutes?: number | null;
  board?: string | null;
};
export type EditalContext = {
  kind: Intencao["tipo"];
  context: string;
  registro?: Registro | undefined;
  analise?: Pareto | undefined;
 };

export type Deps = {
  /** Lido só se a mensagem pedir análise ou plano (evita uma consulta ao banco a cada mensagem). */
  getProfile?: () => Promise<PerfilEstudo | undefined>;
  getFraquezas?: () => Promise<Fraqueza[]>;
  allowFetch?: boolean;
  now?: Date;
  env?: Record<string, string | undefined>;
  sources?: FeedSource[];
  fetchText?: (url: string, headers: Record<string, string>) => Promise<string>;
};

const REGRAS_BLOCO =
  "Regras: use SOMENTE estes dados; não invente percentuais, artigos, questões nem concursos; escreva em texto simples; diga que é uma estimativa de priorização e que a prova real pode variar.";
const MAX = 3600;

const item = (t: PrioridadeTopico, comLei: boolean) => {
  const lei =
    comLei && t.leis[0]
      ? ` [Lei seca: ${t.leis[0].lei}${t.leis[0].artigos.length ? ` — ${t.leis[0].artigos.slice(0, 2).join("; ")}` : ""}]`
      : "";
  return `- ${t.disciplina}: ${truncate(t.texto, 110)}${t.reforco ? " (você costuma errar: reforçar)" : ""}${lei}`;
};

export function blocoAnalise(
  p: Pareto,
  banca: string | undefined,
  linhas: { passo?: string; plano?: string; proximos?: string },
): string {
  const alta = p.topicos.filter((t) => t.relevancia === "alta");
  const media = p.topicos.filter((t) => t.relevancia === "media");
  const baixa = p.topicos.filter((t) => t.relevancia === "baixa");
  const out = [
    `ANÁLISE 80/20 DO EDITAL (calculada pelo sistema). ${REGRAS_BLOCO}`,
    `${banca ? `Banca: ${banca}. ` : ""}Disciplinas: ${p.disciplinas.length}; tópicos: ${p.topicos.length}; origem da priorização: ${p.metodo === "dados" ? "dados reais de questões" : p.metodo === "editorial" ? "critério editorial (não é estatística)" : "neutra (sem sinais)"}.`,
    `ALTA RELEVÂNCIA (estude primeiro, ${alta.length} tópicos):`,
    ...alta.slice(0, 12).map((t) => item(t, true)),
    ...(alta.length > 12 ? [`- ... e mais ${alta.length - 12} de alta relevância`] : []),
    `MÉDIA RELEVÂNCIA (depois, ${media.length} tópicos):`,
    ...media.slice(0, 8).map((t) => item(t, false)),
    ...(media.length > 8 ? [`- ... e mais ${media.length - 8}`] : []),
    `BAIXA RELEVÂNCIA / perfumaria (só se sobrar tempo, ${baixa.length} tópicos)${
      baixa.length
        ? `: ${baixa
            .slice(0, 5)
            .map((t) => truncate(t.texto, 50))
            .join("; ")}`
        : ""
    }`,
    ...p.avisos.map((a) => `Aviso: ${a}`),
  ];
  if (p.banca)
    out.push(`RAIO-X DA BANCA (resumo): ${truncate(raioXTexto(p.banca).replace(/\n/g, " "), 700)}`);
   if (linhas.passo) out.push(`PRÓXIMO PASSO: ${linhas.passo}`);
  if (linhas.plano) out.push(linhas.plano);
  if (linhas.proximos) out.push(linhas.proximos);
  return truncate(out.join("\n"), MAX);
}

export async function analisarTexto(
  texto: string,
  mensagem: string,
  deps: Deps,
): Promise<EditalContext> {
  const parsed = parseEdital(texto);
  if (parsed.disciplinas.length === 0) {
    return {
      kind: "edital_texto",
      context: `EDITAL NÃO RECONHECIDO. ${parsed.avisos.join(" ")} Peça ao aluno para colar o texto do CONTEÚDO PROGRAMÁTICO, com o nome de cada disciplina em uma linha e os tópicos numerados logo abaixo. Não invente conteúdo.`,
    };
  }
  const perfil = (await deps.getProfile?.().catch(() => undefined)) ?? undefined;
  const banca =
    parsed.meta.banca ??
    (perfil?.board ? detectBanca(perfil.board) : undefined) ??
    detectBanca(mensagem);
  const carreira =
    carreiraDaMensagem(`${mensagem} ${parsed.meta.cargo ?? ""}`) ?? carreiraDaMensagem(texto);
  const fraquezas = (await deps.getFraquezas?.().catch(() => [])) ?? [];
  const pareto = analisar8020(parsed, {
    ...(banca ? { banca } : {}),
    ...(carreira ? { carreira } : {}),
    fraquezas,
  });
  const dataProva =
    parsed.meta.dataProva ?? extrairDataProva(mensagem) ?? perfil?.exam_date ?? undefined;
  const horas =
    extrairHoras(mensagem) ?? (perfil?.daily_minutes ? perfil.daily_minutes / 60 : undefined);
  const nomeBanca = pareto.banca?.nome;

  let passo: string | undefined;
  let planoTexto: string | undefined;
  let proximosTexto: string | undefined;
  if (!dataProva || !horas) {
    passo = `Pergunte ${dataProva ? "" : "a data da prova"}${!dataProva && !horas ? " e " : ""}${horas ? "" : "quantas horas livres o aluno tem por dia"} para montar o cronograma diário até a prova.`;
  } else {
    const topicos: TopicoPlano[] = pareto.topicos.map((t, idx) => ({
      chave: `${t.disciplina}:${idx}`,
      disciplina: t.disciplina,
      texto: t.texto,
      relevancia: t.relevancia,
      ...(t.reforco ? { reforco: true } : {}),
    }));
    const plano = gerarPlano({
      dataProva,
      horasPorDia: horas,
      topicos,
      ...(nomeBanca ? { banca: nomeBanca } : {}),
    });
    if (!plano.erro) {
      planoTexto = planoSemanal(plano);
      proximosTexto = proximosDias(plano, 7);
    } else {
      passo = plano.erro || "Confira a data da prova e as horas disponíveis por dia para montar o cronograma.";
    }
  }
  const context = blocoAnalise(pareto, nomeBanca, {
    ...(passo ? { passo } : {}),
    ...(planoTexto ? { plano: planoTexto } : {}),
    ...(proximosTexto ? { proximos: proximosTexto } : {}),
  });
  const registro: Registro = {
    ficha: {
      ...(banca ? { banca: banca } : {}),
      ...(dataProva ? { data_prova: dataProva } : {}),
      ...(horas ? { minutos_dia: Math.round(horas * 60) } : {}),
      disciplinas: parsed.disciplinas.map((d) => truncate(d.nome, 60)).slice(0, 30),
    },
    ponto: "Edital analisado pelo método 80/20: começar pelos tópicos de alta relevância.",
  };
  return { kind: "edital_texto", context, registro, analise: pareto };
}

export async function prepararContextoEditais(
  mensagem: string,
  deps: Deps = {},
): Promise<EditalContext | null> {
  const intencao = detectarIntencao(mensagem);
  if (!intencao) return null;
  const env = deps.env ?? process.env;

  if (intencao.tipo === "edital_texto") return analisarTexto(mensagem, mensagem, deps);

  if (intencao.tipo === "link") {
    if (!deps.allowFetch) {
      return {
        kind: "link",
        context:
          "O aluno enviou um link de edital, mas a leitura automática de links está desligada. Peça gentilmente para ele abrir o edital, copiar o texto do CONTEÚDO PROGRAMÁTICO e colar aqui. Não finja ter lido o link.",
      };
    }
    try {
      const textoBruto = deps.fetchText
        ? await deps.fetchText(intencao.urls[0] as string, {})
        : (await safeFetchText(intencao.urls[0] as string)).text;
      const texto = textoBruto.includes("<html") || textoBruto.includes("<!DOCTYPE")
        ? htmlToText(textoBruto)
        : textoBruto;
      const res = await analisarTexto(texto, mensagem, deps);
      return { ...res, kind: "link" };
    } catch (e) {
      return {
        kind: "link",
        context: `Não consegui ler o link do edital: ${explicarFalha(e)}. Peça ao aluno para colar o texto do CONTEÚDO PROGRAMÁTICO. Não invente o conteúdo do edital.`,
      };
    }
  }

  if (intencao.tipo === "raiox") {
    const perfil = perfilBanca(intencao.banca);
    return {
      kind: "raiox",
      context: `RAIO-X DA BANCA. ${REGRAS_BLOCO}\n${raioXTexto(perfil)}\nPróximo passo: ofereça analisar o edital do aluno (peça para colar o conteúdo programático) e treinar questões no estilo desta banca.`,
    };
  }

  if (intencao.tipo === "abertos") {
    const fontes = deps.sources ?? loadFeedSources(env);
    if (fontes.length === 0) {
      return {
        kind: "abertos",
        context:
          "LISTA DE CONCURSOS ABERTOS INDISPONÍVEL NO MOMENTO. Não invente concursos, vagas nem datas. Oriente o aluno a consultar o site oficial da banca, o Diário Oficial e os portais de concursos, e ofereça analisar o edital assim que ele colar o conteúdo programático.",
      };
    }
    const r = await obterEditais(fontes, deps.fetchText ? { fetchText: deps.fetchText } : {});
    const lista = filtrarEditais(r.items, intencao.filtro);
    if (lista.length === 0) {
      return {
        kind: "abertos",
        context: `Nenhum edital encontrado com esses filtros nas fontes configuradas${r.erros.length ? " (algumas fontes falharam)" : ""}. Diga isso com franqueza, sugira ampliar o filtro (outro estado, nível ou carreira) e não invente concursos.`,
      };
    }
    const linhas = lista.map(
      (e) =>
        `- ${e.titulo}${e.uf ? ` (${e.uf})` : ""} [${e.carreira}${e.nivel.length ? `, ${e.nivel.join("/")}` : ""}${e.banca ? `, banca ${e.banca}` : ""}]${e.publicadoEm ? ` publicado em ${e.publicadoEm}` : ""} ${e.link}`,
    );
    return {
      kind: "abertos",
      context: truncate(
        `EDITAIS ENCONTRADOS (${lista.length}; fonte: feeds configurados${r.origem === "cache-antigo" ? "; lista ANTIGA, as fontes estão fora do ar" : ""}). ${REGRAS_BLOCO} Confirme sempre no edital oficial.\n${linhas.join("\n")}\nPróximo passo: ofereça analisar o edital do concurso que o aluno escolher.`,
        MAX,
      ),
    };
  }

  const perfil = (await deps.getProfile?.().catch(() => undefined)) ?? undefined;
  const falta = [
    perfil?.exam_date ? "" : "a data da prova",
    perfil?.daily_minutes ? "" : "quantas horas livres por dia",
  ].filter(Boolean);
  return {
    kind: "plano",
    context: falta.length
      ? `PLANO DE ATAQUE: antes de montar o cronograma, pergunte ao aluno ${falta.join(" e ")}. Sem o edital, peça também o conteúdo programático para aplicar o método 80/20.`
      : "PLANO DE ATAQUE: o aluno já informou data da prova e horas por dia. Peça o conteúdo programático do edital (colado no chat) para montar o cronograma com o método 80/20.",
  };
}
