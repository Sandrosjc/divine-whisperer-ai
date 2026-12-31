export type VerificationIssue = {
  code: "calc_mismatch" | "missing_source" | "forbidden_promise" | "official_essay_claim" | "missing_analysis";
  message: string;
};

export type VerificationResult = { ok: boolean; issues: VerificationIssue[] };

export function buildSelfCheckRules(opts: {
  hasCalc: boolean;
  hasSearch: boolean;
  isAdvanced: boolean;
}): string {
  const rules: string[] = [];
  if (opts.hasCalc) {
    rules.push("Use exatamente o resultado em CÁLCULO VERIFICADO PELO SERVIDOR; não arredonde de forma contraditória nem altere o valor.");
  }
  if (opts.hasSearch) {
    rules.push("Baseie dados atuais apenas na pesquisa fornecida, cite a URL da fonte e nunca invente links, datas ou números.");
  }
  if (opts.isAdvanced) {
    rules.push("Confira unidades, premissas e contradições; diferencie fatos de estimativas e admita quando faltar dado.");
  }
  return rules.length
    ? ["AUTOVERIFICAÇÃO ANTES DE RESPONDER:", ...rules.map((rule) => `- ${rule}`)].join("\n")
    : "";
}

function numericForms(value: string): Set<string> {
  const compact = value.replace(/[.,\s]+$/g, "").replace(/\s+/g, "").replace(/[^\d,.-]/g, "");
  if (!compact || !/\d/.test(compact)) return new Set();

  const forms = new Set<string>();
  const add = (candidate: string) => {
    const number = Number(candidate);
    if (Number.isFinite(number)) forms.add(number.toString());
  };

  const lastComma = compact.lastIndexOf(",");
  const lastDot = compact.lastIndexOf(".");
  if (lastComma >= 0 && lastDot >= 0) {
    const decimal = Math.max(lastComma, lastDot);
    const integer = compact.slice(0, decimal).replace(/[,.]/g, "");
    const fraction = compact.slice(decimal + 1).replace(/[,.]/g, "");
    add(`${integer}.${fraction}`);
  } else if (lastComma >= 0 || lastDot >= 0) {
    const separator = lastComma >= 0 ? "," : ".";
    const parts = compact.split(separator);
    if (parts.length > 2) {
      add(parts.slice(0, -1).join("") + "." + parts.at(-1));
    } else {
      const [integer = "", fraction = ""] = parts;
      add(`${integer}.${fraction}`);
      if (fraction.length === 3) add(integer + fraction);
    }
  } else {
    add(compact);
  }
  return forms;
}

export function verifyClaraAnswer(
  answer: string,
  opts: { expectedNumbers?: string[]; hadSearch?: boolean; requireBusinessFactors?: boolean } = {},
): VerificationResult {
  const issues: VerificationIssue[] = [];

  if (/\b(garanto|garantimos|certeza absoluta de|prometo)\b.{0,30}\b(aprova[cç][aã]o|passar|vaga)\b/i.test(answer)) {
    issues.push({
      code: "forbidden_promise",
      message: "A resposta promete aprovação, aprovação em prova ou conquista de vaga.",
    });
  }

  if (/nota oficial do inep/i.test(answer) && !/não é.*oficial|nao e.*oficial|estimativa/i.test(answer)) {
    issues.push({
      code: "official_essay_claim",
      message: "A resposta apresenta uma estimativa de nota como se fosse nota oficial do INEP.",
    });
  }

  if (
    opts.hadSearch &&
    !/https:\/\//i.test(answer) &&
    !/não encontrei|nao encontrei|sem dados|não consegui verificar|nao consegui verificar|limitação|limitacao/i.test(answer)
  ) {
    issues.push({
      code: "missing_source",
      message: "A resposta baseada em pesquisa não cita uma URL nem informa uma limitação de dados.",
    });
  }

  if (opts.requireBusinessFactors) {
    const businessFactorGroups = [
      /investimento|capital/i,
      /demanda|mercado|cliente/i,
      /pre[cç]o/i,
      /m[aã]o de obra|trabalho/i,
      /transporte|frete|log[ií]stica/i,
      /energia|[aá]gua/i,
      /embalag/i,
      /perda|desperd[ií]cio/i,
      /imposto|tributo/i,
    ];
    const coveredGroups = businessFactorGroups.filter((pattern) => pattern.test(answer)).length;
    if (coveredGroups < 4) {
      issues.push({
        code: "missing_analysis",
        message: "A análise econômica omitiu fatores práticos essenciais (ex.: investimento, demanda, preço, custos, perdas ou impostos).",
      });
    }
  }

  if (opts.expectedNumbers?.length) {
    const answerNumbers = answer.match(/-?\d[\d\s.,]*/g) ?? [];
    const answerForms = new Set(answerNumbers.flatMap((number) => [...numericForms(number)]));
    const hasExpectedNumber = opts.expectedNumbers.some((expected) =>
      [...numericForms(expected)].some((form) => answerForms.has(form)),
    );
    if (!hasExpectedNumber) {
      issues.push({
        code: "calc_mismatch",
        message: "A resposta não contém nenhum dos valores numéricos esperados pelo cálculo verificado.",
      });
    }
  }

  return { ok: issues.length === 0, issues };
}
