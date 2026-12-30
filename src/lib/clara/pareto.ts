import { COMPETENCIAS_META, ENEM_STATS, ENEM_YEARS } from "@/data/enem-stats-2022-2025";

type Competencia = keyof typeof COMPETENCIAS_META;
type Area = "CN" | "CH" | "LC" | "MT";

const AREA_DISCIPLINE: Record<Area, "ciencias-natureza" | "ciencias-humanas" | "linguagens" | "matematica"> = {
  CN: "ciencias-natureza",
  CH: "ciencias-humanas",
  LC: "linguagens",
  MT: "matematica",
};

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function rankCompetenciasByGap() {
  return (Object.keys(COMPETENCIAS_META) as Competencia[])
    .map((codigo) => {
      const media = +mean(ENEM_YEARS.map((year) => ENEM_STATS[year].competencias[codigo])).toFixed(2);
      return {
        codigo,
        titulo: COMPETENCIAS_META[codigo].titulo,
        media,
        gapAte200: +(200 - media).toFixed(2),
      };
    })
    .sort((a, b) => b.gapAte200 - a.gapAte200);
}

export function rankAreasByGap() {
  return (["CN", "CH", "LC", "MT"] as const)
    .map((codigo: Area) => ({
      codigo,
      media: +mean(ENEM_YEARS.map((year) => ENEM_STATS[year].areas[codigo].media)).toFixed(2),
    }))
    .sort((a, b) => a.media - b.media);
}

export function getParetoPriorityDiscipline(): "ciencias-natureza" | "ciencias-humanas" | "linguagens" | "matematica" {
  const priority = rankAreasByGap()[0];
  return priority ? AREA_DISCIPLINE[priority.codigo] : AREA_DISCIPLINE.CN;
}

export function buildParetoInstructions(focus: "redacao" | "objetiva" | "geral" = "geral"): string {
  const competencias = rankCompetenciasByGap();
  const areas = rankAreasByGap();
  const prioridadesRedacao = competencias.slice(0, 2).map((item) => `${item.codigo} (${item.titulo})`).join(" e ");
  const prioridadesAreas = areas.slice(0, 2).map((item) => item.codigo).join(" e ");
  const alvo = focus === "redacao"
    ? `Na redação, comece pelas maiores lacunas reais: ${prioridadesRedacao}.`
    : focus === "objetiva"
      ? `Nas questões objetivas, comece pelas áreas de menor média: ${prioridadesAreas}.`
      : `Na redação, priorize ${prioridadesRedacao}; nas objetivas, ${prioridadesAreas}.`;
  return `MÉTODO PARETO 80/20: priorize primeiro os erros e dificuldades do próprio aluno, quando informados. Sem histórico individual, use as médias reais do INEP 2022–2025, começando pelas maiores lacunas: ${alvo} Foque em um tópico por vez, explique brevemente e proponha um exercício prático antes de avançar. Use os dados como referência pedagógica, nunca como previsão ou promessa de aprovação.`;
}

export const CLARA_PARETO_INSTRUCTIONS = buildParetoInstructions("geral");
