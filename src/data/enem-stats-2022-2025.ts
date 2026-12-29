/**
 * Dados agregados informados a partir de INEP Microdados ENEM (2022-2025).
 * Médias e quantitativos de participantes por área/competência.
 */
export const ENEM_SOURCE = "INEP Microdados ENEM (2022-2025)";

export const ENEM_YEARS = ["2022", "2023", "2024", "2025"] as const;

export const ENEM_STATS = {
  "2022": {
    linhas: 3476105,
    redacao: { media: 618.48, amostra: 2493442 },
    competencias: { C1: 119.39, C2: 140.96, C3: 114.87, C4: 129.44, C5: 113.82 },
    areas: {
      CN: { media: 495.93, amostra: 2355395 },
      CH: { media: 526.95, amostra: 2493442 },
      LC: { media: 517.44, amostra: 2493442 },
      MT: { media: 542.50, amostra: 2355395 },
    },
  },
  "2023": {
    linhas: 3933955,
    redacao: { media: 617.80, amostra: 2822643 },
    competencias: { C1: 121.55, C2: 139.30, C3: 118.51, C4: 129.80, C5: 108.65 },
    areas: {
      CN: { media: 495.75, amostra: 2692427 },
      CH: { media: 523.35, amostra: 2822643 },
      LC: { media: 518.15, amostra: 2822643 },
      MT: { media: 533.84, amostra: 2692427 },
    },
  },
  "2024": {
    linhas: 4332944,
    redacao: { media: 624.59, amostra: 3167955 },
    competencias: { C1: 119.64, C2: 144.58, C3: 117.96, C4: 128.90, C5: 113.52 },
    areas: {
      CN: { media: 493.93, amostra: 3004981 },
      CH: { media: 511.01, amostra: 3167955 },
      LC: { media: 524.47, amostra: 3167955 },
      MT: { media: 526.97, amostra: 3004981 },
    },
  },
  "2025": {
    linhas: 4810772,
    redacao: { media: 580.80, amostra: 3457555 },
    competencias: { C1: 113.23, C2: 128.58, C3: 112.30, C4: 119.54, C5: 107.15 },
    areas: {
      CN: { media: 499.97, amostra: 3260336 },
      CH: { media: 511.19, amostra: 3457555 },
      LC: { media: 532.12, amostra: 3457555 },
      MT: { media: 519.98, amostra: 3260336 },
    },
  },
} as const;

export const COMPETENCIAS_META = {
  C1: {
    titulo: "Domínio da escrita formal",
    descricao: "Avalia o uso da modalidade escrita formal da língua portuguesa, incluindo ortografia, gramática e registro adequado.",
  },
  C2: {
    titulo: "Compreensão do tema",
    descricao: "Avalia a compreensão da proposta e a aplicação de repertório sociocultural pertinente para desenvolver o tema dentro da estrutura dissertativo-argumentativa.",
  },
  C3: {
    titulo: "Organização dos argumentos",
    descricao: "Avalia a seleção, a relação, a organização e a interpretação de informações, fatos e argumentos em defesa de um ponto de vista.",
  },
  C4: {
    titulo: "Coesão textual",
    descricao: "Avalia o uso de mecanismos linguísticos necessários à construção da argumentação e à articulação entre as partes do texto.",
  },
  C5: {
    titulo: "Proposta de intervenção",
    descricao: "Avalia a elaboração de proposta de intervenção para o problema abordado, respeitando os direitos humanos e apresentando seus elementos.",
  },
} as const;

/**
 * Síntese pedagógica compacta para contexto da Professora Clara.
 * Os valores das competências são médias anuais informadas para cada ano.
 */
export const CLARA_ENEM_STATS_SUMMARY =
  "Fonte: INEP Microdados ENEM (2022-2025). Médias anuais da redação: 2022 618,48; 2023 617,80; 2024 624,59; 2025 580,80. Competências (2022/2023/2024/2025): C1 119,39/121,55/119,64/113,23; C2 140,96/139,30/144,58/128,58; C3 114,87/118,51/117,96/112,30; C4 129,44/129,80/128,90/119,54; C5 113,82/108,65/113,52/107,15. C5 (proposta de intervenção) teve a menor média nos quatro anos, seguida de C3; C2 teve a maior média nos quatro anos. Use esses dados como referência pedagógica, sem prometer resultados individuais.";
