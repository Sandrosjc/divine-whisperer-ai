/**
 * PLANO DE ATAQUE DIÁRIO ATÉ A PROVA
 * ==================================
 * TypeScript puro, sem dependências. Recebe a data da prova, as horas livres por dia e os tópicos já classificados pelo
 * Pareto 80/20 (pareto8020.ts) e devolve o cronograma dia a dia. Determinístico: mesma entrada, mesmo plano.
 *
 * Fases (sobre os DIAS DE ESTUDO, que excluem os dias de descanso):
 *   BASE (~55%)  estuda primeiro os tópicos ALTA; se acabarem, adianta os de MÉDIA
 *   MÉDIA (~25%) continua pela fila (o que sobrou de ALTA, depois MÉDIA)
 *   REVISÃO (~20%, no mínimo 4 dias; 7 se houver 28+ dias) sem conteúdo novo: revisão espaçada, questões e simulados
 *   RETA FINAL   os 2 últimos dias: só revisão leve e descanso
 * Cada dia de estudo: 50% estudo ativo, 35% questões no estilo da banca, 15% revisão (assuntos de 1, 7 e 30 dias de estudo atrás
 * e os de reforço). Tópicos BAIXA e "sem dados" não entram na fila; fica o aviso para revisá-los por último, com cautela.
 */
export type RelevanciaPlano = "alta" | "media" | "baixa";
export type TopicoPlano = {
  chave: string;
  disciplina: string;
  texto: string;
  relevancia: RelevanciaPlano;
  /** O aluno erra este assunto com frequência: ganha +20 min. */
  reforco?: boolean;
};

export type Bloco = {
  tipo: "estudo" | "questoes" | "revisao" | "simulado" | "descanso";
  minutos: number;
  foco: string[];
};
export type Fase = "base" | "media" | "revisao" | "reta_final";
export type DiaPlano = { data: string; fase: Fase; minutos: number; blocos: Bloco[] };

export type EntradaPlano = {
  /** AAAA-MM-DD. */
  dataProva: string;
  horasPorDia: number;
  /** AAAA-MM-DD; padrão: hoje no fuso de São Paulo. */
  hoje?: string;
  /** Dias da semana sem estudo (0 = domingo ... 6 = sábado). Padrão: só domingo. */
  diasDescanso?: number[];
  topicos: TopicoPlano[];
  /** Nome da banca, para os rótulos ("Questões da Cebraspe"). */
  banca?: string;
};

export type PlanoEstudo = {
  hoje: string;
  dataProva: string;
  minutosPorDia: number;
  diasAteProva: number;
  diasDeEstudo: number;
  fases: { nome: Fase; inicio: string; fim: string; dias: number }[];
  dias: DiaPlano[];
  /** Chaves dos tópicos ALTA que não couberam no tempo disponível. */
  naoCouberam: string[];
  avisos: string[];
  erro?: string;
};

// ---------------------------------------------------------------- datas (UTC, só calendário)
const DIA = 86400000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
export const somarDias = (d: string, n: number): string =>
  iso(Date.parse(`${d}T00:00:00Z`) + n * DIA);
export const diasEntre = (a: string, b: string): number =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DIA);
const diaDaSemana = (d: string): number => new Date(`${d}T00:00:00Z`).getUTCDay();
const hojeSP = (): string =>
  new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
const ddmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const cortar = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const limitar = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const rotulo = (t: TopicoPlano) => `${t.disciplina}: ${cortar(t.texto, 60)}`;

/** Alterna entre disciplinas para o dia não ficar monótono (mantém a ordem de prioridade dentro de cada uma). */
export function intercalar<T extends { disciplina: string }>(itens: T[]): T[] {
  const grupos = new Map<string, T[]>();
  for (const t of itens) grupos.set(t.disciplina, [...(grupos.get(t.disciplina) ?? []), t]);
  const filas = [...grupos.values()];
  const out: T[] = [];
  while (filas.some((f) => f.length)) for (const f of filas) if (f.length) out.push(f.shift() as T);
  return out;
}

type Item = { t: TopicoPlano; resta: number };
const estimativa = (t: TopicoPlano) => (t.relevancia === "alta" ? 60 : 40) + (t.reforco ? 20 : 0);

/** Gasta `minutos` das filas, na ordem, e devolve os tópicos tocados. */
function consumir(filas: Item[][], minutos: number): TopicoPlano[] {
  const usados: TopicoPlano[] = [];
  let m = minutos;
  for (const fila of filas) {
    while (m > 0 && fila.length) {
      const it = fila[0] as Item;
      const u = Math.min(m, it.resta);
      if (!usados.includes(it.t)) usados.push(it.t);
      it.resta -= u;
      m -= u;
      if (it.resta <= 0) fila.shift();
    }
  }
  return usados;
}

export function gerarPlano(inp: EntradaPlano): PlanoEstudo {
  const hoje = inp.hoje ?? hojeSP();
  const horasInvalidas = !Number.isFinite(inp.horasPorDia) || inp.horasPorDia <= 0;
  const minutosPorDia = horasInvalidas
    ? 0
    : Math.round(limitar(inp.horasPorDia, 0.5, 12) * 60);
  const diasAteProva = diasEntre(hoje, inp.dataProva);
  const base: PlanoEstudo = {
    hoje,
    dataProva: inp.dataProva,
    minutosPorDia,
    diasAteProva,
    diasDeEstudo: 0,
    fases: [],
    dias: [],
    naoCouberam: [],
    avisos: [],
  };
  if (horasInvalidas)
    return { ...base, erro: "Informe uma quantidade válida de horas de estudo por dia." };
  if (!(diasAteProva > 0)) return { ...base, erro: "A data da prova já passou ou é hoje." };

  const descanso = new Set(inp.diasDescanso ?? [0]);
  const datas: string[] = [];
  for (let i = 0; i < diasAteProva; i++) {
    const d = somarDias(hoje, i);
    if (!descanso.has(diaDaSemana(d))) datas.push(d);
  }
  if (datas.length === 0)
    return { ...base, erro: "Não há dias de estudo disponíveis até a prova." };
  const N = datas.length;
  const avisos: string[] = [];
  if (N < 7)
    avisos.push("Falta pouco tempo: o plano foca nos tópicos de ALTA relevância e na revisão.");

  let nBase: number;
  let nMedia: number;
  if (N < 14) {
    nBase = Math.max(1, Math.floor(N * 0.6));
    nMedia = 0;
  } else {
    nBase = Math.round(N * 0.55);
    nMedia = Math.round(N * 0.25);
    const minRevisao = N >= 28 ? 7 : 4;
    if (N - nBase - nMedia < minRevisao) nBase = Math.max(1, N - nMedia - minRevisao);
  }

  const altas = intercalar(inp.topicos.filter((t) => t.relevancia === "alta"));
  const medias = intercalar(inp.topicos.filter((t) => t.relevancia === "media"));
  const filaAlta: Item[] = altas.map((t) => ({ t, resta: estimativa(t) }));
  const filaMedia: Item[] = medias.map((t) => ({ t, resta: estimativa(t) }));
  const reforcos = [...altas, ...medias].filter((t) => t.reforco);
  const banca = inp.banca ? `da ${inp.banca}` : "da banca";

  const dias: DiaPlano[] = [];
  const estudados: TopicoPlano[][] = [];
  let simulados = 0;
  let giro = 0;

  for (let i = 0; i < N; i++) {
    const data = datas[i] as string;
    const restantes = N - i;
    const fase: Fase =
      restantes <= 2 && N >= 4
        ? "reta_final"
        : i < nBase
          ? "base"
          : i < nBase + nMedia
            ? "media"
            : "revisao";
    const m = minutosPorDia;
    const blocos: Bloco[] = [];
    let doDia: TopicoPlano[] = [];

    const revisaoEspacada = (): string[] => {
      const alvo = [1, 7, 30].flatMap((o) => estudados[i - o] ?? []);
      const extra = reforcos.length ? [reforcos[giro++ % reforcos.length] as TopicoPlano] : [];
      const foco = [...new Set([...alvo, ...extra].map(rotulo))].slice(0, 3);
      return foco.length ? foco : ["Resumos e caderno de erros"];
    };

    if (fase === "base" || fase === "media") {
      const mEstudo = Math.round(m * 0.5);
      const mQuestoes = Math.round(m * 0.35);
      doDia = consumir([filaAlta, filaMedia], mEstudo);
      const recentes = [...new Set([...doDia, ...(estudados[i - 1] ?? [])].map(rotulo))].slice(
        0,
        3,
      );
      blocos.push(
        {
          tipo: "estudo",
          minutos: mEstudo,
          foco: doDia.length ? doDia.map(rotulo) : ["Revisão geral dos tópicos de ALTA relevância"],
        },
        {
          tipo: "questoes",
          minutos: mQuestoes,
          foco: recentes.length
            ? recentes.map((r) => `Questões ${banca}: ${r}`)
            : [`Questões ${banca} dos tópicos de ALTA relevância`],
        },
        { tipo: "revisao", minutos: m - mEstudo - mQuestoes, foco: revisaoEspacada() },
      );
    } else if (fase === "revisao") {
      const idx = i - nBase - nMedia;
      if (idx % 7 === 6 || (restantes <= 10 && idx % 4 === 3)) {
        simulados++;
        const mSim = Math.min(Math.round(m * 0.7), 240);
        blocos.push(
          { tipo: "simulado", minutos: mSim, foco: [`Simulado completo no estilo ${banca}`] },
          {
            tipo: "revisao",
            minutos: m - mSim,
            foco: ["Corrigir o simulado e anotar os erros no caderno"],
          },
        );
      } else {
        const mRev = Math.round(m * 0.5);
        const rot = altas.length
          ? [
              altas[giro++ % altas.length] as TopicoPlano,
              altas[giro++ % altas.length] as TopicoPlano,
            ]
          : [];
        blocos.push(
          {
            tipo: "revisao",
            minutos: mRev,
            foco: [...new Set([...revisaoEspacada(), ...rot.map(rotulo)])].slice(0, 4),
          },
          {
            tipo: "questoes",
            minutos: m - mRev,
            foco: [`Questões ${banca} misturando as disciplinas`],
          },
        );
      }
    } else {
      const mDescanso = Math.round(m * 0.2);
      blocos.push(
        {
          tipo: "revisao",
          minutos: m - mDescanso,
          foco: [
            "Releitura de resumos e da lei seca dos tópicos de ALTA relevância",
            "Erros do caderno",
          ],
        },
        {
          tipo: "descanso",
          minutos: mDescanso,
          foco: ["Sem conteúdo novo. Durma bem e organize os documentos da prova"],
        },
      );
    }
    estudados.push(doDia);
    dias.push({ data, fase, minutos: m, blocos });
  }

  const naoCouberam = filaAlta.map((it) => it.t.chave);
  if (naoCouberam.length)
    avisos.push(
      `Não coube estudar ${naoCouberam.length} tópico(s) de ALTA relevância no tempo disponível: aumente as horas por dia ou priorize os primeiros da lista.`,
    );
  if (filaMedia.length)
    avisos.push(
      `${filaMedia.length} tópico(s) de MÉDIA relevância ficaram sem tempo de estudo; revise-os por último.`,
    );
  if (simulados === 0 && N >= 14)
    avisos.push("Reserve um dia por semana para simulado completo nas últimas semanas.");
  const fases = (["base", "media", "revisao", "reta_final"] as Fase[]).flatMap((nome) => {
    const ds = dias.filter((d) => d.fase === nome);
    return ds.length
      ? [
          {
            nome,
            inicio: (ds[0] as DiaPlano).data,
            fim: (ds[ds.length - 1] as DiaPlano).data,
            dias: ds.length,
          },
        ]
      : [];
  });
  return { ...base, diasDeEstudo: N, fases, dias, naoCouberam, avisos };
}

const NOME_FASE: Record<Fase, string> = {
  base: "base (tópicos de ALTA)",
  media: "média + questões",
  revisao: "revisão e simulados",
  reta_final: "reta final",
};

/** Plano em semanas, em texto simples e curto, para guardar na memória do aluno (máx. 3.900 caracteres). */
export function planoSemanal(p: PlanoEstudo): string {
  if (p.erro) return p.erro;
  const linhas = [
    `Prova em ${ddmm(p.dataProva)}/${p.dataProva.slice(0, 4)}. ${Math.round(p.minutosPorDia / 6) / 10} h por dia.`,
  ];
  for (let i = 0; i < p.dias.length; i += 7) {
    const sem = p.dias.slice(i, i + 7);
    const foco = [
      ...new Set(
        sem.flatMap((d) => d.blocos.filter((b) => b.tipo === "estudo").flatMap((b) => b.foco)),
      ),
    ].slice(0, 4);
    const sims = sem.flatMap((d) => d.blocos).filter((b) => b.tipo === "simulado").length;
    linhas.push(
      `Semana ${i / 7 + 1} (${ddmm((sem[0] as DiaPlano).data)} a ${ddmm((sem[sem.length - 1] as DiaPlano).data)}) - ${NOME_FASE[(sem[0] as DiaPlano).fase]}${foco.length ? `: ${foco.join("; ")}` : ""}${sims ? `. Simulados: ${sims}` : ""}.`,
    );
  }
  return cortar(linhas.join("\n"), 3900);
}

/** Os próximos `n` dias em texto simples. */
export function proximosDias(p: PlanoEstudo, n = 7): string {
  if (p.erro) return p.erro;
  return p.dias
    .slice(0, n)
    .map(
      (d) =>
        `${ddmm(d.data)}: ${d.blocos.map((b) => `${b.tipo} ${b.minutos} min${b.foco[0] ? ` (${cortar(b.foco[0], 70)})` : ""}`).join(" | ")}`,
    )
    .join("\n");
}
