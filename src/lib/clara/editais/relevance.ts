/**
 * Algoritmo 80/20 (Princípio de Pareto) aplicado ao conteúdo programático.
 *
 * Nota de cada tópico = peso da disciplina no edital ÷ nº de tópicos dela × prioridade × ajuste da banca.
 *  - peso da disciplina: nº de questões (ou peso) informado no edital; sem informação, todas valem o mesmo;
 *  - prioridade: estatística REAL (TopicStats) quando existir; senão a tabela EDITORIAL (legislacao.ts); senão neutra (1);
 *  - ajuste da banca: pequeno (±10 a 20%) conforme o foco da banca (lei seca / jurisprudência).
 * Depois ordena e classifica por soma acumulada: ALTA até cobrir 80% do total (no máximo 30% dos tópicos), MÉDIA até 95%, BAIXA o resto.
 * Regra de segurança: o melhor tópico de cada disciplina nunca fica em BAIXA (existe nota de corte por disciplina).
 * O resultado é uma ESTIMATIVA de priorização e diz de onde veio (dados, editorial ou neutro). Nunca produz "% de questões".
 */
import { perfilBanca, perfilComEstatisticas, type BancaProfile, type BancaStats } from "./bancas";
import { casarTopico, type LeiArtigos } from "./legislacao";
import { norm } from "./text";
import type { BancaId, Carreira, DisciplinaId, ParsedEdital, Relevancia } from "./types";

export type TopicStats = {
  totalQuestoes: number;
  topicos: { disc?: DisciplinaId; chave: string; frequencia: number }[];
};
export type Fraqueza = { disc?: DisciplinaId; chave: string; vezes: number };

export type Opcoes = {
  banca?: BancaId;
  carreira?: Carreira;
  bancaStats?: BancaStats;
  stats?: TopicStats;
  fraquezas?: Fraqueza[];
};

export type PrioridadeTopico = {
  chave: string;
  disciplina: string;
  discId: DisciplinaId;
  indice: string;
  texto: string;
  score: number;
  share: number;
  acumulado: number;
  relevancia: Relevancia;
  confianca: "dados" | "editorial" | "neutro";
  porque: string[];
  leis: LeiArtigos[];
  /** O aluno erra este assunto com frequência: o cronograma dedica mais tempo (não muda a relevância para a prova). */
  reforco: boolean;
};

export type ResumoDisciplina = {
  nome: string;
  id: DisciplinaId;
  topicos: number;
  share: number;
  alta: number;
  media: number;
  baixa: number;
};

export type Pareto = {
  topicos: PrioridadeTopico[];
  disciplinas: ResumoDisciplina[];
  metodo: "dados" | "editorial" | "neutro";
  banca?: BancaProfile | undefined;
  coberturaAlta: number;
  avisos: string[];
};

const mediana = (v: number[]): number => {
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? (s[m] as number) : ((s[m - 1] as number) + (s[m] as number)) / 2;
};
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const arred = (n: number, c = 1000) => Math.round(n * c) / c;

function ajusteBanca(t: string, perfil: BancaProfile | undefined): number {
  if (!perfil) return 1;
  if (
    /\b(jurisprudencia|sumula|sumulas|informativo|stf|stj)\b/.test(t) &&
    perfil.foco.jurisprudencia === "alto"
  )
    return 1.2;
  if (
    /\b(lei|leis|artigo|artigos|estatuto|codigo|decreto|constituicao)\b/.test(t) &&
    perfil.foco.leiSeca === "alto"
  )
    return 1.1;
  return 1;
}

export function analisar8020(edital: ParsedEdital, opts: Opcoes = {}): Pareto {
  const avisos: string[] = [];
  const bancaId = opts.banca ?? edital.meta.banca;
  const perfil = bancaId ? perfilComEstatisticas(perfilBanca(bancaId), opts.bancaStats) : undefined;

  const pesos = edital.disciplinas.map(
    (d) => d.questoes ?? (d.peso !== undefined ? d.peso * 10 : undefined),
  );
  const conhecidos = pesos.filter((p): p is number => p !== undefined && p > 0);
  const padrao = conhecidos.length ? mediana(conhecidos) : 1;
  const freqMedia =
    opts.stats && opts.stats.topicos.length
      ? opts.stats.topicos.reduce((n, s) => n + s.frequencia, 0) / opts.stats.topicos.length
      : 0;

  type Bruto = Omit<PrioridadeTopico, "share" | "acumulado" | "relevancia">;
  const brutos: Bruto[] = [];
  let acertosDados = 0;
  let acertosEditorial = 0;
  edital.disciplinas.forEach((d, di) => {
    const pesoDisc = (pesos[di] ?? 0) > 0 ? (pesos[di] as number) : padrao;
    for (const t of d.topicos) {
      const nt = norm(t.texto);
      let prior = 1;
      let confianca: Bruto["confianca"] = "neutro";
      let porque: string[] = [];
      let leis: LeiArtigos[] = [];
      const cas = casarTopico(d.id, t.texto, opts.carreira);
      if (cas) leis = cas.leis;
      if (opts.stats && freqMedia > 0) {
        const s = opts.stats.topicos.find(
          (x) => (x.disc === undefined || x.disc === d.id) && nt.includes(norm(x.chave)),
        );
        if (s) {
          prior = clamp(s.frequencia / freqMedia, 0.5, 3);
          confianca = "dados";
          porque = [
            `apareceu em ${s.frequencia} das ${opts.stats.totalQuestoes} questões analisadas`,
          ];
          acertosDados++;
        } else {
          prior = 0.8;
          porque = ["não apareceu na amostra de questões analisadas"];
        }
      } else if (cas) {
        prior = cas.prior;
        confianca = "editorial";
        porque = cas.porque;
        acertosEditorial++;
      }
      const reforco = (opts.fraquezas ?? []).some(
        (f) =>
          f.vezes >= 1 && (f.disc === undefined || f.disc === d.id) && nt.includes(norm(f.chave)),
      );
      brutos.push({
        chave: t.chave,
        disciplina: d.nome,
        discId: d.id,
        indice: t.indice,
        texto: t.texto,
        score: (pesoDisc / d.topicos.length) * prior * ajusteBanca(nt, perfil),
        confianca,
        porque,
        leis,
        reforco,
      });
    }
  });

  const n = brutos.length;
  const ordem = brutos.map((b, i) => ({ b, i })).sort((x, y) => y.b.score - x.b.score || x.i - y.i);
  const total = ordem.reduce((s, o) => s + o.b.score, 0);
  const maxAlta = Math.max(1, Math.ceil(0.3 * n));
  let acum = 0;
  let nAlta = 0;
  const topicos: PrioridadeTopico[] = ordem.map(({ b }) => {
    const antes = acum;
    const share = total > 0 ? b.score / total : 0;
    acum += share;
    let relevancia: Relevancia = "baixa";
    if (antes < 0.8 && nAlta < maxAlta) {
      relevancia = "alta";
      nAlta++;
    } else if (antes < 0.95) relevancia = "media";
    return {
      ...b,
      score: arred(b.score),
      share: arred(share),
      acumulado: arred(Math.min(1, acum)),
      relevancia,
    };
  });

  // Regra de segurança: o melhor tópico de cada disciplina nunca fica em BAIXA.
  const vistos = new Set<DisciplinaId | string>();
  for (const t of topicos) {
    const k = t.disciplina;
    if (vistos.has(k)) continue;
    vistos.add(k);
    if (t.relevancia === "baixa") t.relevancia = "media";
  }

  const disciplinas: ResumoDisciplina[] = edital.disciplinas.map((d) => {
    const meus = topicos.filter((t) => t.disciplina === d.nome);
    return {
      nome: d.nome,
      id: d.id,
      topicos: meus.length,
      share: arred(meus.reduce((s, t) => s + t.share, 0)),
      alta: meus.filter((t) => t.relevancia === "alta").length,
      media: meus.filter((t) => t.relevancia === "media").length,
      baixa: meus.filter((t) => t.relevancia === "baixa").length,
    };
  });

  const metodo: Pareto["metodo"] =
    acertosDados > 0 ? "dados" : acertosEditorial > 0 ? "editorial" : "neutro";
  if (n === 0) avisos.push("Não há tópicos para priorizar.");
  else if (metodo === "dados")
    avisos.push(
      "Prioridade calculada com a contagem real de questões analisadas, combinada ao peso das disciplinas no edital.",
    );
  else if (metodo === "editorial")
    avisos.push(
      "Estimativa: combina o peso das disciplinas no edital com critérios editoriais do time. Não é estatística da banca; confirme nas últimas provas.",
    );
  else
    avisos.push(
      "Sem sinais suficientes para diferenciar os tópicos: a ordem é neutra. Informe a banca e o cargo para melhorar a priorização.",
    );
  if (conhecidos.length === 0 && n > 0)
    avisos.push(
      "O edital colado não informa número de questões por disciplina; considerei todas com o mesmo peso.",
    );
  return {
    topicos,
    disciplinas,
    metodo,
    banca: perfil,
    coberturaAlta: arred(
      topicos.filter((t) => t.relevancia === "alta").reduce((s, t) => s + t.share, 0),
    ),
    avisos,
  };
}
