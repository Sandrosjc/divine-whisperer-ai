const QUICK_EXCLUSIONS = [
  /\b(?:qual|quais)\s+a\s+diferen[cç]a\s+entre\s+.+/i,
  /\b(?:oi|ol[aá]|bom dia|boa tarde|boa noite|tudo bem)\b/i,
  /\b(?:treinar|treino|quest[aã]o|simulado)\b.*\b(?:enem|pareto)\b/i,
  /\b(?:m[eé]todo)\s+pareto\b/i,
];

const BUSINESS_SIGNALS = [
  /\b\d+(?:[.,]\d+)?\s*(?:m\s*[²2]|metros?\s*quadrados?|hectares?|ha)\b/i,
  /\b(?:pouco dinheiro|investimento|capital|or[cç]amento|capital inicial)\b/i,
  /\b(?:lucrar|lucro|renda|atividade|neg[oó]cio|produ[cç][aã]o|produtividade)\b/i,
  /\b(?:comparar|compara[cç][aã]o|melhor op[cç][aã]o|alternativas?)\b/i,
  /\b(?:custo|custos|margem|fluxo de caixa|viabilidade|retorno financeiro)\b/i,
  /\b(?:plantar|cultivar|criar|produzir|vender)\b/i,
];

export function needsScenarioAnalysis(text: string): boolean {
  if (typeof text !== "string" || !text.trim()) return false;
  if (QUICK_EXCLUSIONS.some((pattern) => pattern.test(text.trim()))) return false;
  const signals = BUSINESS_SIGNALS.filter((pattern) => pattern.test(text)).length;
  const decisionContext = /\b(?:vale a pena|compensa|quanto rende|quanto posso ganhar|qual atividade|o que produzir|o que plantar|qual neg[oó]cio)\b/i.test(text);
  return signals >= 2 || (signals >= 1 && decisionContext);
}

export function buildScenarioChecklist(userMessage: string): string {
  if (!needsScenarioAnalysis(userMessage)) return "";
  return [
    "ANÁLISE ESTRUTURADA DE CENÁRIO REAL:",
    "Compare pelo menos 3 alternativas realistas antes de recomendar uma; explique vantagens, limitações e critérios de escolha.",
    "Para cada alternativa, avalie explicitamente: investimento inicial, produtividade estimada, demanda local, preço de venda, mão de obra, transporte, energia/água, embalagens, perdas e impostos.",
    "Separe claramente FATOS VERIFICADOS de ESTIMATIVAS. Identifique fontes e datas quando disponíveis; não invente números exatos sem base nem apresente suposições como dados confirmados.",
    "Quando houver projeção, inclua cenários conservador, base e otimista, declarando premissas e fatores que podem alterar os resultados.",
    "Se faltarem dados essenciais, informe o que falta e faça perguntas objetivas; não force uma recomendação conclusiva sem base suficiente.",
  ].join("\n");
}
