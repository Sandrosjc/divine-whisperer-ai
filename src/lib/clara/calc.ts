type CalcResult = { principal: number; ratePct: number; periods: number; amount: number; interest: number; formatted: string };

function parseNumber(value: string | undefined): number {
  if (value === undefined) return NaN;
  const cleaned = value.trim().replace(/R\$\s*/gi, "").replace(/\s/g, "");
  if (cleaned.includes(",")) return Number(cleaned.replace(/\./g, "").replace(",", "."));
  if (/^-?\d{1,3}(\.\d{3})+$/.test(cleaned)) return Number(cleaned.replace(/\./g, ""));
  return Number(cleaned);
}

export function safeEvalExpression(raw: string): number | null {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 200) return null;
  const source = raw.replace(/×/g, "*").replace(/÷/g, "/").replace(/,/g, ".");
  if (!/^[\d\s.+*/^()\-]+$/.test(source)) return null;
  let i = 0;
  const skip = () => { while (/\s/.test(source[i] ?? "")) i++; };
  const number = (): number | null => {
    skip();
    const start = i;
    while (/[\d.]/.test(source[i] ?? "")) i++;
    if (start === i) return null;
    const token = source.slice(start, i);
    if (!/^\d+(?:\.\d+)?$/.test(token)) return null;
    const n = Number(token);
    return Number.isFinite(n) ? n : null;
  };
  const primary = (): number | null => {
    skip();
    if (source[i] === "(") {
      i++;
      const v = expression();
      skip();
      if (source[i++] !== ")") return null;
      return v;
    }
    return number();
  };
  const unary = (): number | null => {
    skip();
    if (source[i] === "+" || source[i] === "-") {
      const sign = source[i++] === "-" ? -1 : 1;
      const v = unary();
      return v === null ? null : sign * v;
    }
    return primary();
  };
  const power = (): number | null => {
    const left = unary();
    if (left === null) return null;
    skip();
    if (source[i] === "^") {
      i++;
      const right = power();
      if (right === null) return null;
      const result = left ** right;
      return Number.isFinite(result) ? result : null;
    }
    return left;
  };
  const term = (): number | null => {
    let value = power();
    if (value === null) return null;
    while (true) {
      skip();
      const op = source[i];
      if (op !== "*" && op !== "/") break;
      i++;
      const rhs = power();
      if (rhs === null || (op === "/" && rhs === 0)) return null;
      value = op === "*" ? value * rhs : value / rhs;
      if (!Number.isFinite(value)) return null;
    }
    return value;
  };
  const expression = (): number | null => {
    let value = term();
    if (value === null) return null;
    while (true) {
      skip();
      const op = source[i];
      if (op !== "+" && op !== "-") break;
      i++;
      const rhs = term();
      if (rhs === null) return null;
      value = op === "+" ? value + rhs : value - rhs;
      if (!Number.isFinite(value)) return null;
    }
    return value;
  };
  const result = expression();
  skip();
  return result !== null && i === source.length && Number.isFinite(result) ? result : null;
}

const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmt = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 8 });

export function tryPercentCalculation(text: string): { label: string; value: number; formatted: string } | null {
  const s = text.replace(/\./g, (m, offset) => m);
  let m = s.match(/(?:R\$\s*)?([\d.,]+)\s+(?:recebeu|teve|com)\s+desconto\s+de\s+([\d.,]+)\s*%/i);
  if (m) {
    const value = parseNumber(m[1]) * (1 - parseNumber(m[2]) / 100);
    return Number.isFinite(value) ? { label: "Desconto de " + m[2] + "% sobre " + m[1], value, formatted: /R\$/i.test(m[0]) ? money(value) : fmt(value) } : null;
  }
  m = s.match(/(?:R\$\s*)?([\d.,]+)\s+(?:[a-zÀ-ÿ]+\s+){0,2}(?:aumentou|subiu|cresceu|cresce)\s+(?:em\s+)?([\d.,]+)\s*%/i);
  if (m) {
    const value = parseNumber(m[1]) * (1 + parseNumber(m[2]) / 100);
    return Number.isFinite(value) ? { label: "Aumento de " + m[2] + "% sobre " + m[1], value, formatted: /R\$/i.test(m[0]) ? money(value) : fmt(value) } : null;
  }
  m = s.match(/([\d.,]+)\s*%\s*de\s*(?:R\$\s*)?([\d.,]+)/i);
  if (m) {
    const value = parseNumber(m[1]) / 100 * parseNumber(m[2]);
    return Number.isFinite(value) ? { label: m[1] + "% de " + m[2], value, formatted: /R\$/i.test(m[0]) ? money(value) : fmt(value) } : null;
  }
  m = s.match(/(?:desconto\s+de\s*([\d.,]+)\s*%\s+sobre|([\d.,]+)\s*%\s+desconto\s+sobre)\s*(?:R\$\s*)?([\d.,]+)/i);
  if (m) {
    const rate = m[1] ?? m[2];
    const base = m[3];
    const value = parseNumber(base) * (1 - parseNumber(rate) / 100);
    return Number.isFinite(value) ? { label: "Desconto de " + rate + "% sobre " + base, value, formatted: /R\$/i.test(m[0]) ? money(value) : fmt(value) } : null;
  }
  m = s.match(/(?:aumento\s+de\s*)?([\d.,]+)\s*%\s*(?:de\s*)?(?:aumento\s+sobre|sobre)\s*(?:R\$\s*)?([\d.,]+)/i);
  if (m) {
    const value = parseNumber(m[2]) * (1 + parseNumber(m[1]) / 100);
    return Number.isFinite(value) ? { label: "Aumento de " + m[1] + "% sobre " + m[2], value, formatted: /R\$/i.test(m[0]) ? money(value) : fmt(value) } : null;
  }
  m = s.match(/(?:R\$\s*)?([\d.,]+)\s+(mais|menos)\s+([\d.,]+)\s*%/i);
  if (m) {
    const base = parseNumber(m[1]), rate = parseNumber(m[3]) / 100;
    const value = base * (m[2]?.toLowerCase() === "mais" ? 1 + rate : 1 - rate);
    return Number.isFinite(value) ? { label: base + " " + m[2] + " " + m[3] + "%", value, formatted: /R\$/i.test(m[0]) ? money(value) : fmt(value) } : null;
  }
  return null;
}

function interestInputs(text: string): { principal: number; ratePct: number; periods: number; unit: "meses" | "anos" } | null {
  const p = text.match(/(?:capital|principal)\s*(?:de|:)?\s*R?\$?\s*([\d.,]+)|R\$\s*([\d.,]+)/i);
  const r = text.match(/([\d.,]+)\s*%\s*ao\s*(m[eê]s|ano)/i);
  const t = text.match(/(?:por|durante|prazo de)\s*(\d+)\s*(mes(?:es)?|anos?)/i);
  if (!p || !r || !t) return null;
  const principal = parseNumber(p[1] ?? p[2]), ratePct = parseNumber(r[1]), periods = Number(t[1]);
  const unit = /^m/i.test(t[2] ?? "") ? "meses" : "anos";
  if (!(principal > 0 && ratePct >= 0 && periods > 0)) return null;
  const rateUnit = /^m/i.test(r[2] ?? "") ? "meses" : "anos";
  if (rateUnit !== unit) return null;
  return { principal, ratePct, periods, unit };
}

export function tryCompoundInterest(text: string): CalcResult | null {
  if (!/juros\s+compostos/i.test(text)) return null;
  const input = interestInputs(text);
  if (!input) return null;
  const amount = input.principal * (1 + input.ratePct / 100) ** input.periods;
  const interest = amount - input.principal;
  if (!Number.isFinite(amount)) return null;
  return { ...input, amount, interest, formatted: money(amount) };
}

export function trySimpleInterest(text: string): CalcResult | null {
  if (!/juros\s+simples/i.test(text)) return null;
  const input = interestInputs(text);
  if (!input) return null;
  const interest = input.principal * (input.ratePct / 100) * input.periods;
  const amount = input.principal + interest;
  if (!Number.isFinite(amount)) return null;
  return { ...input, amount, interest, formatted: money(amount) };
}

export function tryDivisionCalculation(text: string): { label: string; value: number; formatted: string } | null {
  let m = text.match(/divid(?:a|ir)\s+(?:R\$\s*)?([\d.,]+)\s+por\s+([\d.,]+)/i);
  if (!m) m = text.match(/(?:R\$\s*)?([\d.,]+)\s+(?:foi\s+)?dividid[ao](?:\s+igualmente)?\s+(?:entre|por)\s+(\d+)/i);
  if (!m) return null;
  const value = parseNumber(m[1]), divisor = parseNumber(m[2]);
  if (!Number.isFinite(value) || !Number.isFinite(divisor) || divisor === 0) return null;
  const result = value / divisor;
  const currency = /R\$/i.test(m[0]);
  return Number.isFinite(result) ? { label: value + " dividido por " + divisor, value: result, formatted: currency ? money(result) : fmt(result) } : null;
}


export function tryRuleOfThree(text: string): { label: string; value: number; formatted: string } | null {
  const patterns = [
    /se\s+([\d.,]+)\s+\S+\s+(?:custam|custa|usam|usa|gastam|gasta|levam|leva)\s+(R\$\s*)?([\d.,]+)\s*[^?.\d]*?,\s*quanto\s+(?:custam|custa|ser[aá]\s+necess[aá]rio|gastam|gasta)\s+([\d.,]+)/i,
    /percorre\s+([\d.,]+)\s*km\s+com\s+([\d.,]+)\s+litros?[^?\d]*?(\d+(?:[.,]\d+)?)\s*km/i,
    /receita\s+para\s+([\d.,]+)\s+pessoas?\s+usa\s+([\d.,]+)\s*(g|kg|ml|l)\b[^?\d]*?para\s+([\d.,]+)\s+pessoas?/i,
  ];
  for (let index = 0; index < patterns.length; index++) {
    const pattern = patterns[index];
    if (!pattern) continue;
    const m = text.match(pattern);
    if (!m) continue;
    const a = parseNumber(m[1]);
    const b = parseNumber(index === 0 ? m[3] : m[2]);
    const c = parseNumber(index === 0 || index === 2 ? m[4] : m[3]);
    if (a === 0 || ![a, b, c].every(Number.isFinite)) return null;
    const value = b * c / a;
    if (!Number.isFinite(value)) return null;
    const currency = index === 0 && Boolean(m[2]);
    const unit = index === 1 ? " litros" : index === 2 ? " " + m[3] : "";
    return { label: "Regra de três", value, formatted: (currency ? money(value) : fmt(value)) + unit };
  }
  return null;
}

export function trySimpleProbability(text: string): { label: string; value: number; formatted: string } | null {
  const m = text.match(/([\d]+)\s+bolas?\s+([a-zÀ-ÿ]+)\s+e\s+([\d]+)\s+(?:bolas?\s+)?([a-zÀ-ÿ]+).*?probabilidade\s+(?:percentual\s+)?de\s+(?:retirar|tirar|sair)\s+(?:uma\s+)?([a-zÀ-ÿ]+)/i);
  if (m) {
    const a = Number(m[1]), b = Number(m[3]);
    const radical = (s: string | undefined) => (s ?? "").toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[sao]+$/, "");
    const wanted = radical(m[5]);
    const favorable = wanted === radical(m[2]) ? a : wanted === radical(m[4]) ? b : 0;
    if (a + b > 0 && favorable > 0) {
      const value = favorable / (a + b) * 100;
      return { label: "Probabilidade de " + m[5], value, formatted: fmt(value) + "%" };
    }
  }
  const die = text.match(/dado\s+honesto.*probabilidade\s+(?:percentual\s+)?de\s+sair\s+(?:n[uú]mero\s+)?(par|[ií]mpar)/i);
  if (die) return { label: "Probabilidade de sair " + die[1], value: 50, formatted: "50%" };
  return null;
}

export function tryAverageCalculation(text: string): { label: string; value: number; formatted: string } | null {
  const m = text.match(/m[eé]dia\s+(?:aritm[eé]tica\s+)?(?:de|entre)\s+(\d+(?:[.,]\d+)*(?:\s*,\s*\d+(?:[.,]\d+)*)*(?:\s+e\s+\d+(?:[.,]\d+)*)?)/i);
  if (!m?.[1]) return null;
  const tokens = m[1].trim().split(/,\s*|\s+e\s+/i).map((part) => part.trim()).filter(Boolean);
  const values = tokens.map(parseNumber);
  if (values.length < 2 || values.some((value) => !Number.isFinite(value))) return null;
  const result = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Number.isFinite(result) ? { label: "Média de " + values.join(", "), value: result, formatted: fmt(result) } : null;
}

export function buildCalcContext(userMessage: string): string {
  const pct = tryPercentCalculation(userMessage);
  if (pct) return "CÁLCULO VERIFICADO PELO SERVIDOR (use exatamente estes números; não invente nem altere o resultado):\n" + pct.label + " = " + pct.formatted + ".";
  const compound = tryCompoundInterest(userMessage);
  if (compound) return "CÁLCULO VERIFICADO PELO SERVIDOR (use exatamente estes números; não invente nem altere o resultado):\nJuros compostos: M = C × (1 + i)^t = " + compound.formatted + " (juros: " + money(compound.interest) + ").";
  const simple = trySimpleInterest(userMessage);
  if (simple) return "CÁLCULO VERIFICADO PELO SERVIDOR (use exatamente estes números; não invente nem altere o resultado):\nJuros simples: M = C × (1 + i × t) = " + simple.formatted + " (juros: " + money(simple.interest) + ").";
  const average = tryAverageCalculation(userMessage);
  if (average) return "CÁLCULO VERIFICADO PELO SERVIDOR (use exatamente estes números; não invente nem altere o resultado):\n" + average.label + " = " + average.formatted + ".";
  const division = tryDivisionCalculation(userMessage);
  if (division) return "CÁLCULO VERIFICADO PELO SERVIDOR (use exatamente estes números; não invente nem altere o resultado):\n" + division.label + " = " + division.formatted + ".";
  const rule = tryRuleOfThree(userMessage);
  if (rule) return "CÁLCULO VERIFICADO PELO SERVIDOR (use exatamente estes números; não invente nem altere o resultado):\n" + rule.label + " = " + rule.formatted + ".";
  const probability = trySimpleProbability(userMessage);
  if (probability) return "CÁLCULO VERIFICADO PELO SERVIDOR (use exatamente estes números; não invente nem altere o resultado):\n" + probability.label + " = " + probability.formatted + ".";
  if (!/[+*/^×÷-]/.test(userMessage)) return "";
  const expression = userMessage.match(/[\d.,()\s]+(?:[+*/^×÷-][\d.,()\s]+)+/);
  if (!expression) return "";
  const cleanedExpression = expression[0].trim().replace(/[.,;\s]+$/g, "");
  const value = safeEvalExpression(cleanedExpression);
  return value === null ? "" : "CÁLCULO VERIFICADO PELO SERVIDOR (use exatamente estes números; não invente nem altere o resultado):\n" + cleanedExpression + " = " + fmt(value) + ".";
}
