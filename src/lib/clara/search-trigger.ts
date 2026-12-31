const CURRENT_DATA = /\\b(?:d[oó]lar|euro|bitcoin|btc|usd|eur|c[aâ]mbio|cota[cç][aã]o|selic|ipca|infla[cç][aã]o|sal[aá]rio m[ií]nimo|hoje|ontem|agora|atualmente|atual|recente|[uú]ltim[oa]|este ano|esse ano|em 2026|em 2027|feriado(?:s)?|cnpj|cep|ibge|banco central|di[aá]rio oficial|edital aberto|inscri[cç][oõ]es abertas|lei atualizada|pre[cç]o atual)\\b/i;
const EXPLICIT_REQUEST = /\\b(?:pesquis(?:e|a|ar)|busqu(?:e|a)|buscar na internet|fonte oficial|link oficial|confira na internet|segundo o site)\\b/i;
const GREETING = /^(?:oi+|ol[aá]|bom dia|boa tarde|boa noite|obrigad[oa]s?|valeu|tudo bem|e a[ií]|opa|hello|hi|thanks)[!.?,\\s]*$/i;

export function needsWebSearch(text: string): boolean {
  if (typeof text !== "string") return false;
  const value = text.trim();
  if (value.length < 8 || GREETING.test(value)) return false;
  return CURRENT_DATA.test(value) || EXPLICIT_REQUEST.test(value);
}

export const shouldAttachWebSearch = needsWebSearch;
