import { getParetoPriorityDiscipline } from "@/lib/clara/pareto";

type EnemDiscipline = "linguagens" | "ciencias-humanas" | "ciencias-natureza" | "matematica";

const DISCIPLINE_OFFSET: Record<EnemDiscipline, number> = {
  linguagens: 0,
  "ciencias-humanas": 45,
  "ciencias-natureza": 90,
  matematica: 135,
};

const DISCIPLINE_LABEL: Record<string, string> = {
  linguagens: "Linguagens",
  "ciencias-humanas": "Ciências Humanas",
  "ciencias-natureza": "Ciências da Natureza",
  matematica: "Matemática",
};
const formatDiscipline = (value: string) => DISCIPLINE_LABEL[value] ?? value;

export type EnemExam = {
  year: number;
  title?: string;
  disciplines: string[];
  languages: string[];
};

export type EnemQuestion = {
  statement: string;
  baseText: string;
  alternatives: Record<"A" | "B" | "C" | "D" | "E", string>;
  answer: "A" | "B" | "C" | "D" | "E";
  discipline: string;
  year: number;
  language: string;
};

export type EnemQuestionRequest = { year?: number; discipline?: EnemDiscipline; pareto?: boolean };
type QuestionOptions = { year?: number; discipline?: string; offset?: number; random?: boolean };

const FALLBACK_BASE_URL = "https://api.enem.dev";
const CACHE_TTL_MS = 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 6000;
let examsCache: { value: EnemExam[]; expiresAt: number } | null = null;

export function getEnemApiBaseUrl(): string {
  const configured = process.env["ENEM_API_BASE_URL"]?.trim().replace(/\/+$/, "").replace(/\/v1$/i, "");
  if (!configured) return FALLBACK_BASE_URL;
  try {
    const parsed = new URL(configured);
    if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash) {
      return FALLBACK_BASE_URL;
    }
    return configured;
  } catch {
    return FALLBACK_BASE_URL;
  }
}

function cleanText(value: unknown): string {
  return typeof value === "string" ? value.replace(/\u0000/g, "").trim().slice(0, 12000) : "";
}

function normalizeDiscipline(value: unknown): string {
  if (typeof value === "string") return value.trim().toLowerCase();
  if (value && typeof value === "object" && "value" in value && typeof value.value === "string") {
    return value.value.trim().toLowerCase();
  }
  return "";
}

function sanitizeExam(value: unknown): EnemExam | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const year = Number(item["year"]);
  if (!Number.isInteger(year) || year < 2009 || year > 2100) return null;
  const disciplines = Array.isArray(item["disciplines"]) ? item["disciplines"].map(normalizeDiscipline).filter(Boolean) : [];
  const languages = Array.isArray(item["languages"]) ? item["languages"].map(normalizeDiscipline).filter(Boolean) : [];
  return {
    year,
    ...(typeof item["title"] === "string" ? { title: cleanText(item["title"]) } : {}),
    disciplines,
    languages,
  };
}

function sanitizeQuestion(value: unknown, year: number): EnemQuestion | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const title = cleanText(item["title"] ?? item["statement"] ?? item["question"]);
  const alternativesIntroduction = cleanText(item["alternativesIntroduction"]);
  const statement = [title, alternativesIntroduction].filter(Boolean).join("\n\n");
  const baseText = cleanText(item["context"] ?? item["baseText"] ?? item["text"]);
  const rawAlternatives = Array.isArray(item["alternatives"]) ? item["alternatives"] : [];
  const alternatives = {} as EnemQuestion["alternatives"];
  for (const raw of rawAlternatives) {
    if (!raw || typeof raw !== "object") continue;
    const alternative = raw as Record<string, unknown>;
    const letter = String(alternative["letter"] ?? alternative["label"] ?? "").toUpperCase();
    if (/^[A-E]$/.test(letter)) alternatives[letter as keyof typeof alternatives] = cleanText(alternative["text"] ?? alternative["content"]);
  }
  const answer = String(item["correctAlternative"] ?? item["correct_alternative"] ?? item["answer"] ?? "").toUpperCase();
  if (!statement || !/^[A-E]$/.test(answer) || !["A", "B", "C", "D", "E"].every((key) => Boolean(alternatives[key as keyof typeof alternatives]))) {
    return null;
  }
  return {
    statement,
    baseText,
    alternatives,
    answer: answer as EnemQuestion["answer"],
    discipline: normalizeDiscipline(item["discipline"]) || "não informada",
    year: Number.isInteger(Number(item["year"])) ? Number(item["year"]) : year,
    language: cleanText(item["language"] ?? item["idiom"] ?? "português") || "português",
  };
}

async function requestJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { method: "GET", headers: { Accept: "application/json" }, signal: controller.signal });
    if (!response.ok) throw new Error("ENEM API HTTP " + response.status);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchEnemExams(): Promise<EnemExam[]> {
  if (examsCache && examsCache.expiresAt > Date.now()) return examsCache.value;
  try {
    const data = await requestJson(getEnemApiBaseUrl() + "/v1/exams");
    const list = Array.isArray(data)
      ? data
      : data && typeof data === "object" && Array.isArray((data as Record<string, unknown>)["exams"])
        ? (data as { exams: unknown[] }).exams
        : [];
    const exams = list.map(sanitizeExam).filter((exam): exam is EnemExam => exam !== null);
    if (exams.length) examsCache = { value: exams, expiresAt: Date.now() + CACHE_TTL_MS };
    return exams;
  } catch {
    return [];
  }
}

function mapDiscipline(value?: string): string | undefined {
  if (!value) return undefined;
  const normalized = value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/_/g, "-");
  const aliases: Record<string, string> = {
    linguagens: "linguagens",
    languages: "linguagens",
    "ciencias-humanas": "ciencias-humanas",
    "human-sciences": "ciencias-humanas",
    "ciencias-natureza": "ciencias-natureza",
    "natural-sciences": "ciencias-natureza",
    matematica: "matematica",
    mathematics: "matematica",
  };
  return aliases[normalized];
}

export async function fetchEnemQuestion(opts: QuestionOptions = {}): Promise<EnemQuestion | null> {
  try {
    const exams = await fetchEnemExams();
    if (!exams.length) return null;
    const requestedYear = Number(opts.year);
    const preferred = Number.isInteger(requestedYear) ? exams.find((exam) => exam.year === requestedYear) : undefined;
    const ordered = preferred
      ? [preferred, ...exams.filter((exam) => exam.year !== preferred.year).sort((a, b) => b.year - a.year)]
      : [...exams].sort((a, b) => b.year - a.year);
    const discipline = mapDiscipline(opts.discipline);
    const offset = Number.isInteger(opts.offset) && Number(opts.offset) >= 0
      ? Number(opts.offset)
      : discipline
        ? (DISCIPLINE_OFFSET[discipline as EnemDiscipline] ?? 0) + (opts.random ? Math.floor(Math.random() * 26) : 0)
        : 0;
    for (const exam of ordered) {
      if (discipline && exam.disciplines.length && !exam.disciplines.includes(discipline)) continue;
      const query = new URLSearchParams({ limit: discipline ? "10" : "1", offset: String(offset) });
      if (discipline) query.set("discipline", discipline);
      try {
        const data = await requestJson(getEnemApiBaseUrl() + "/v1/exams/" + exam.year + "/questions?" + query.toString());
        const list = Array.isArray(data)
          ? data
          : data && typeof data === "object" && Array.isArray((data as Record<string, unknown>)["questions"])
            ? (data as { questions: unknown[] }).questions
            : [];
        const matching = list
          .map((item) => sanitizeQuestion(item, exam.year))
          .filter((item): item is EnemQuestion => item !== null && (!discipline || item.discipline === discipline));
        const question = opts.random && matching.length > 0
          ? matching[Math.floor(Math.random() * matching.length)]
          : matching[0];
        if (question) return {
          ...question,
          year: exam.year,
        };
      } catch {
        continue;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function detectEnemQuestionRequest(text: string, priorContext = ""): EnemQuestionRequest | null {
  const normalized = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const contextNormalized = priorContext.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const mentionsEnem = /\b(enem|exame nacional do ensino medio)\b/.test(normalized) || /\b(enem|exame nacional do ensino medio)\b/.test(contextNormalized);
  const asksQuestion = /\b(quest(?:ao|oes)|exercicio(?:s)?|simulado(?:s)?|prova(?:s)?|pergunta(?:s)?)\b/.test(normalized);
  const wantsPareto = /\b(pareto|80\s*\/\s*20|80-20|o que mais cai|maior impacto)\b/.test(normalized);
  const wantsPractice = /\b(trein(?:ar|o|e)|pratic(?:ar|a|e)|estud(?:ar|e|o)|comec(?:ar|e|a)|quest(?:ao|oes)|exercicio(?:s)?|simulado(?:s)?|prova(?:s)?|pergunta(?:s)?)\b/.test(normalized);
  if (!(mentionsEnem && asksQuestion) && !(wantsPareto && wantsPractice)) return null;
  const yearMatch = normalized.match(/\b(20(?:0[9]|1\d|2[0-6]))\b/);
  const disciplinePatterns: Array<[EnemDiscipline, RegExp]> = [
    ["ciencias-humanas", /\b(ciencias? humanas?|humanas?)\b/],
    ["ciencias-natureza", /\b(ciencias? da natureza|natureza)\b/],
    ["matematica", /\b(matematica|mat)\b/],
    ["linguagens", /\b(linguagens?|lingua portuguesa|portugues)\b/],
  ];
  const found = disciplinePatterns.find(([, pattern]) => pattern.test(normalized));
  return {
    ...(yearMatch ? { year: Number(yearMatch[1]) } : {}),
    ...(found ? { discipline: found[0] } : wantsPareto ? { discipline: getParetoPriorityDiscipline() } : {}),
    ...(wantsPareto ? { pareto: true } : {}),
  };
}

/** Texto exibido diretamente pelo servidor, sem passar pelo modelo. */
export function formatEnemQuestionForStudent(question: EnemQuestion, opts?: { pareto?: boolean }): string {
  const disciplineLabel = formatDiscipline(question.discipline);
  const alternatives = (["A", "B", "C", "D", "E"] as const)
    .map((letter) => letter + ") " + question.alternatives[letter])
    .join("\n");
  return [
    ...(opts?.pareto ? ["Treino Pareto 80/20: começando por " + disciplineLabel + " (uma das menores médias nacionais no ENEM 2022–2025)."] : []),
    "Questão oficial do ENEM — " + question.year,
    "Área: " + disciplineLabel,
    question.baseText,
    question.statement,
    alternatives,
    "Qual alternativa você escolheria? Responda com a letra ou explique seu raciocínio. Depois vou corrigir com você.",
  ].filter(Boolean).join("\n\n");
}
export function formatEnemContext(question: EnemQuestion): string {
  const alternatives = (["A", "B", "C", "D", "E"] as const)
    .map((letter) => letter + ") " + question.alternatives[letter])
    .join("\n");
  return [
    "[CONTEXTO INTERNO — QUESTÃO OFICIAL DO ENEM]",
    "Ano: " + question.year + " | Área: " + question.discipline + " | Idioma: " + question.language,
    question.baseText ? "Texto-base: " + question.baseText : "",
    "Enunciado: " + question.statement,
    alternatives,
    "Gabarito oficial (USO INTERNO, NÃO REVELAR): " + question.answer,
    "Apresente UMA questão oficial por vez. Não revele, sugira nem confirme o gabarito antes de o aluno responder. Aguarde a resposta do aluno; só então informe se acertou e explique.",
    "[FIM DO CONTEXTO INTERNO]",
  ].filter(Boolean).join("\n");
}
