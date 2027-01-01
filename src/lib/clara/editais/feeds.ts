/**
 * Motor de editais abertos: lê feeds públicos (RSS/Atom e listas JSON), normaliza e classifica por
 * região (UF), nível de escolaridade e carreira, e filtra por esses critérios.
 *
 * Fontes: nada vem embutido. O time cadastra as fontes que TEM DIREITO de usar em CLARA_EDITAIS_FEEDS (JSON). Não raspa
 * páginas de sites que não oferecem feed ou API autorizados; respeite os termos de uso de cada fonte.
 */
import { detectBanca } from "./bancas";
import { safeFetchText } from "./safe-fetch";
import { decodeEntities, hashId, htmlToText, norm, truncate } from "./text";
import type { BancaId, Carreira, Edital, Nivel, UF } from "./types";
import { UFS } from "./types";

export type RawItem = {
  title: string;
  link: string;
  date?: string | undefined;
  description?: string | undefined;
  orgao?: string | undefined;
};

// ---------------- leitura dos formatos ----------------
const stripCdata = (s: string) => s.replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1");
const clean = (s: string) =>
  decodeEntities(htmlToText(stripCdata(s)))
    .replace(/\s+/g, " ")
    .trim();

function tag(xml: string, name: string): string | undefined {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i").exec(xml);
  return m ? clean(m[1] as string) : undefined;
}

function atomLink(xml: string): string | undefined {
  const links = [...xml.matchAll(/<link\b([^>]*)\/?>/gi)].map((m) => m[1] as string);
  const alt =
    links.find((a) => /rel=["']alternate["']/i.test(a)) ??
    links.find((a) => !/rel=/i.test(a)) ??
    links[0];
  return alt ? /href=["']([^"']+)["']/i.exec(alt)?.[1] : undefined;
}

/** RSS 2.0 e Atom. Descarta itens sem título ou sem link http(s). Máximo de 300 itens por feed. */
export function parseFeed(xml: string): RawItem[] {
  const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) ?? [];
  const out: RawItem[] = [];
  for (const b of blocks.slice(0, 300)) {
    const title = tag(b, "title");
    const link =
      tag(b, "link") ||
      atomLink(b) ||
      (/^https?:\/\//i.test(tag(b, "guid") ?? "") ? tag(b, "guid") : undefined);
    if (!title || !link || !/^https?:\/\//i.test(link)) continue;
    out.push({
      title,
      link,
      date: tag(b, "pubDate") ?? tag(b, "published") ?? tag(b, "updated") ?? tag(b, "dc:date"),
      description: tag(b, "description") ?? tag(b, "summary") ?? tag(b, "content"),
    });
  }
  return out;
}

export type JsonMapping = {
  list?: string;
  title: string;
  link: string;
  date?: string;
  description?: string;
  orgao?: string;
};

function getPath(obj: unknown, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (cur, key) =>
        cur !== null && typeof cur === "object" ? (cur as Record<string, unknown>)[key] : undefined,
      obj,
    );
}
const asStr = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() ? clean(v) : typeof v === "number" ? String(v) : undefined;

/** Lista JSON (por exemplo, de uma API autorizada) com mapeamento de campos por caminho ("dados.itens", "orgao.nome"). */
export function parseJsonList(json: unknown, map: JsonMapping): RawItem[] {
  const list = map.list ? getPath(json, map.list) : json;
  if (!Array.isArray(list)) return [];
  const out: RawItem[] = [];
  for (const row of list.slice(0, 300)) {
    const title = asStr(getPath(row, map.title));
    const link = asStr(getPath(row, map.link));
    if (!title || !link || !/^https?:\/\//i.test(link)) continue;
    out.push({
      title,
      link,
      date: map.date ? asStr(getPath(row, map.date)) : undefined,
      description: map.description ? asStr(getPath(row, map.description)) : undefined,
      orgao: map.orgao ? asStr(getPath(row, map.orgao)) : undefined,
    });
  }
  return out;
}

// ---------------- classificação ----------------
const UF_RE = UFS.join("|");
const NOMES_UF: [RegExp, UF][] = [
  [/\bAcre\b/, "AC"],
  [/\bAlagoas\b/, "AL"],
  [/\bAmap[aá]\b/, "AP"],
  [/\bAmazonas\b/, "AM"],
  [/\bBahia\b/, "BA"],
  [/\bCear[aá]\b/, "CE"],
  [/\bDistrito Federal\b/, "DF"],
  [/\bEsp[ií]rito Santo\b/, "ES"],
  [/\bGoi[aá]s\b/, "GO"],
  [/\bMaranh[aã]o\b/, "MA"],
  [/\bMato Grosso do Sul\b/, "MS"],
  [/\bMato Grosso\b/, "MT"],
  [/\bMinas Gerais\b/, "MG"],
  [/\bPar[aá]\b(?!\s+(?:o|a|os|as)\b)/, "PA"],
  [/\bPara[ií]ba\b/, "PB"],
  [/\bParan[aá]\b/, "PR"],
  [/\bPernambuco\b/, "PE"],
  [/\bPiau[ií]\b/, "PI"],
  [/\bRio de Janeiro\b/, "RJ"],
  [/\bRio Grande do Norte\b/, "RN"],
  [/\bRio Grande do Sul\b/, "RS"],
  [/\bRond[oô]nia\b/, "RO"],
  [/\bRoraima\b/, "RR"],
  [/\bSanta Catarina\b/, "SC"],
  [/\bS[aã]o Paulo\b/, "SP"],
  [/\bSergipe\b/, "SE"],
  [/\bTocantins\b/, "TO"],
];
const FEDERAL_RE =
  /\b(DOU|TRF\d?|PF|PRF|INSS|IBGE|CNU|MPU|DPU|TST|STJ|STF|Banco do Brasil|Caixa|Petrobras|Correios|Uni[aã]o|Minist[eé]rio|Governo Federal|Marinha|Ex[eé]rcito|Aeron[aá]utica)\b/;

export function detectUF(text: string): UF | "BR" | undefined {
  const hyphen = new RegExp(`\\s[-–—]\\s(${UF_RE})(?=$|[\\s/,.:;)\\]-])`).exec(text);
  if (hyphen) return hyphen[1] as UF;
  const paren = new RegExp(`[(/\\[](${UF_RE})(?=$|[\\s/,.:;)\\]-])`).exec(text);
  if (paren) return paren[1] as UF;
  for (const [re, uf] of NOMES_UF) if (re.test(text)) return uf;
  const loose = new RegExp(`(?:^|\\s)(${UF_RE})(?=$|[\\s/,.:;)\\]-])`).exec(text);
  if (loose) return loose[1] as UF;
  return FEDERAL_RE.test(text) ? "BR" : undefined;
}

export function detectNivel(text: string): Nivel[] {
  const t = norm(text);
  const out = new Set<Nivel>();
  if (/\b(ensino |nivel )?superior\b/.test(t)) out.add("superior");
  if (/\b(ensino |nivel )?medio\b|\bnivel tecnico\b/.test(t)) out.add("medio");
  if (/\b(ensino |nivel )?fundamental\b/.test(t)) out.add("fundamental");
  if (out.size === 0) {
    if (
      /\b(delegado|auditor|analista|juiz|promotor|procurador|perito|engenheiro|medico|advogado|enfermeiro)\b/.test(
        t,
      )
    )
      out.add("superior");
    else if (/\b(tecnico|escrevente|soldado|guarda|auxiliar|escriturario)\b/.test(t))
      out.add("medio");
  }
  return [...out];
}

const CARREIRA_RULES: [Carreira, RegExp][] = [
  [
    "policial",
    /\b(Pol[ií]cia|PM|PF|PRF|PC|Bombeiros?|Guarda (Municipal|Civil)|Penal|Delegado|Soldado|Agente Penitenci[aá]rio|Perito Criminal)\b/,
  ],
  ["fiscal", /\b(Fiscal|Auditor|SEFAZ|Receita|Tribut[aá]ri[ao]|Fazenda|ISS|ICMS|AFRFB)\b/i],
  [
    "tribunais",
    /\b(Tribunal|TJ[A-Z]{0,2}|TRT\d*|TRF\d*|TRE\d*|TST|STJ|STF|Justi[cç]a|Minist[eé]rio P[uú]blico|MPU?[A-Z]{0,2}|Defensoria|DPE|DPU|Oficial de Justi[cç]a|Escrevente)\b/,
  ],
  [
    "saude",
    /\b(Sa[uú]de|Hospital|M[eé]dic[oa]|Enfermei|SUS|Farmac|Odont|Psic[oó]log|Fisioterap|Nutri[cç]|Vigil[aâ]ncia Sanit[aá]ria)\w*/i,
  ],
  [
    "educacao",
    /\b(Educa[cç][aã]o|Professor\w*|Escola|Universidade|UF[A-Z]{1,3}|Instituto Federal|IF[A-Z]{0,3}|Magist[eé]rio|Pedagog\w*)\b/,
  ],
  [
    "administrativo",
    /\b(Prefeitura|C[aâ]mara|Assembleia|Administrativ\w*|Agente Administrativo|Auxiliar|INSS|Autarquia|Conselho|Fundação)\b/i,
  ],
];

export function detectCarreira(text: string): Carreira {
  for (const [c, re] of CARREIRA_RULES) if (re.test(text)) return c;
  return "outros";
}

function toIsoDate(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const t = Date.parse(raw);
  return Number.isNaN(t) ? undefined : new Date(t).toISOString().slice(0, 10);
}

export function normalizeItem(raw: RawItem, fonte: string): Edital {
  const alvo = `${raw.title} ${raw.orgao ?? ""} ${raw.description ?? ""}`;
  const banca: BancaId | undefined = detectBanca(alvo);
  const carreira = detectCarreira(`${raw.title} ${raw.orgao ?? ""}`);
  return {
    id: hashId(raw.link),
    titulo: truncate(raw.title, 200),
    link: raw.link,
    fonte,
    carreira: carreira === "outros" ? detectCarreira(alvo) : carreira,
    uf: detectUF(`${raw.title} ${raw.orgao ?? ""}`) ?? detectUF(alvo),
    nivel: detectNivel(alvo),
    banca,
    orgao: raw.orgao,
    publicadoEm: toIsoDate(raw.date),
    resumo: raw.description ? truncate(raw.description, 280) : undefined,
  };
}

// ---------------- filtro ----------------
export type EditalFiltro = {
  uf?: UF;
  nivel?: Nivel;
  carreira?: Carreira;
  banca?: BancaId;
  q?: string;
  limite?: number;
};

export function filtrarEditais(items: Edital[], f: EditalFiltro): Edital[] {
  const q = f.q ? norm(f.q) : "";
  const out = items.filter(
    (e) =>
      (!f.uf || e.uf === f.uf) &&
      (!f.nivel || e.nivel.includes(f.nivel)) &&
      (!f.carreira || e.carreira === f.carreira) &&
      (!f.banca || e.banca === f.banca) &&
      (!q || norm(`${e.titulo} ${e.orgao ?? ""}`).includes(q)),
  );
  return out.slice(0, f.limite ?? 20);
}

function dedupe(items: Edital[]): Edital[] {
  const seen = new Set<string>();
  return items.filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true)));
}

// ---------------- fontes e cache ----------------
export type FeedSource = {
  id: string;
  nome: string;
  url: string;
  formato: "rss" | "json";
  mapping?: JsonMapping | undefined;
  /**
   * Cabeçalhos da requisição, p. ex. {"x-api-key": "${MINHA_CHAVE_API}"}. O trecho ${NOME} é trocado pelo valor da variável
   * de ambiente NOME na hora da chamada, então a chave nunca precisa ficar escrita no JSON da configuração.
   */
  headers?: Record<string, string> | undefined;
};

/** Troca ${VARIAVEL} pelo valor do ambiente. Se a variável não existir, o cabeçalho é descartado (nunca vai "undefined"). */
export function resolverHeaders(
  h: Record<string, string> | undefined,
  env: Record<string, string | undefined> = process.env,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(h ?? {})) {
    let ok = true;
    const val = v.replace(/\$\{([A-Z0-9_]+)\}/g, (_m, name: string) => {
      const e = env[name];
      if (!e) ok = false;
      return e ?? "";
    });
    if (ok && /^[A-Za-z0-9-]+$/.test(k) && !/[\r\n]/.test(val)) out[k] = val;
  }
  return out;
}

/** Lê CLARA_EDITAIS_FEEDS (JSON). Ignora fontes inválidas ou sem https. No máximo 10. */
export function loadFeedSources(
  env: Record<string, string | undefined> = process.env,
): FeedSource[] {
  const raw = env["CLARA_EDITAIS_FEEDS"];
  if (!raw) return [];
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];
  const out: FeedSource[] = [];
  for (const s of list.slice(0, 10)) {
    const o = s as Partial<FeedSource> | null;
    if (
      !o ||
      typeof o.url !== "string" ||
      !o.url.startsWith("https://") ||
      typeof o.id !== "string" ||
      !o.id
    )
      continue;
    const formato = o.formato === "json" ? "json" : "rss";
    if (
      formato === "json" &&
      (!o.mapping || typeof o.mapping.title !== "string" || typeof o.mapping.link !== "string")
    )
      continue;
    const headers =
      o.headers && typeof o.headers === "object"
        ? Object.fromEntries(Object.entries(o.headers).filter(([, v]) => typeof v === "string"))
        : undefined;
    out.push({
      id: o.id,
      nome: typeof o.nome === "string" && o.nome ? o.nome : o.id,
      url: o.url,
      formato,
      mapping: o.mapping,
      headers,
    });
  }
  return out;
}

export type EditaisResult = {
  items: Edital[];
  erros: string[];
  origem: "cache" | "rede" | "cache-antigo";
};
type FetchText = (url: string, headers: Record<string, string>) => Promise<string>;
const cache = new Map<string, { at: number; value: Omit<EditaisResult, "origem"> }>();
export const limparCacheEditais = () => cache.clear();

export async function obterEditais(
  sources: FeedSource[],
  deps: { fetchText?: FetchText; agora?: number; ttlMs?: number } = {},
): Promise<EditaisResult> {
  const agora = deps.agora ?? Date.now();
  const ttl = deps.ttlMs ?? 3 * 3600_000;
  const key = sources.map((s) => `${s.id}@${s.url}`).join("|");
  const hit = cache.get(key);
  if (hit && agora - hit.at < ttl) return { ...hit.value, origem: "cache" };
  const fetchText: FetchText =
    deps.fetchText ??
    (async (u, headers) => (await safeFetchText(u, { maxBytes: 3_000_000, headers })).text);
  const settled = await Promise.allSettled(
    sources.map(async (s) => {
      const body = await fetchText(s.url, resolverHeaders(s.headers));
      const raws =
        s.formato === "json" && s.mapping
          ? parseJsonList(JSON.parse(body), s.mapping)
          : parseFeed(body);
      return raws.map((r) => normalizeItem(r, s.nome));
    }),
  );
  const items: Edital[] = [];
  const erros: string[] = [];
  settled.forEach((r, i) => {
    if (r.status === "fulfilled") items.push(...r.value);
    else erros.push(`${sources[i]?.nome ?? "fonte"}: não foi possível ler`);
  });
  const value = {
    items: dedupe(items).sort((a, b) => (b.publicadoEm ?? "").localeCompare(a.publicadoEm ?? "")),
    erros,
  };
  if (items.length > 0 || sources.length === 0) {
    cache.set(key, { at: agora, value });
    return { ...value, origem: "rede" };
  }
  // APIs gratuitas caem ou atingem o limite: melhor mostrar a última lista boa (marcada como antiga) do que nada.
  if (hit) return { items: hit.value.items, erros, origem: "cache-antigo" };
  return { ...value, origem: "rede" };
}
