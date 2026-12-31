import { runClaraBenchmark } from "../src/lib/clara/benchmark-runner";
import type { BenchmarkCategory } from "../src/lib/clara/benchmark-cases";

const args = new Map(
  process.argv.slice(2).map((argument) => {
    const separator = argument.indexOf("=");
    return separator < 0
      ? [argument.replace(/^--/, ""), "true"]
      : [argument.slice(2, separator), argument.slice(separator + 1)];
  }),
);

const url = (args.get("url") ?? "https://www.chequetto.online").replace(/\/$/, "");
const categoryValue = args.get("category");
const categories = categoryValue ? categoryValue.split(",") as BenchmarkCategory[] : undefined;
const limitValue = args.get("limit");
const limit = limitValue === undefined ? 6 : Number(limitValue);

if (!Number.isInteger(limit) || limit < 0) {
  throw new Error("--limit deve ser um inteiro maior ou igual a zero.");
}

const validCategories: BenchmarkCategory[] = [
  "matematica",
  "logica",
  "ciencia",
  "interpretacao",
  "pesquisa",
  "problemas_reais",
];
if (categories?.some((category) => !validCategories.includes(category))) {
  throw new Error(`--category inválida. Use: ${validCategories.join(", ")}.`);
}

const report = await runClaraBenchmark({
  categories,
  limit,
  ask: async (prompt) => {
    const response = await fetch(`${url}/api/public/guest-chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lang: "pt",
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const payload = await response.json().catch(() => ({})) as {
      text?: string;
      error?: string;
      message?: string;
    };
    if (!response.ok) {
      throw new Error(payload.message ?? payload.error ?? `HTTP ${response.status}`);
    }
    if (typeof payload.text !== "string") {
      throw new Error(payload.error ?? "A API não retornou o campo text.");
    }
    return payload.text;
  },
});

console.log(`Nota geral: ${report.summary.scorePct}% (${report.summary.passed}/${report.summary.total})`);
console.log("Nota por categoria:");
for (const [category, score] of Object.entries(report.summary.byCategory)) {
  if (score.total > 0) {
    console.log(`- ${category}: ${score.scorePct}% (${score.passed}/${score.total})`);
  }
}
const failed = report.results.filter((result) => !result.ok);
console.log(`Itens com falha: ${failed.length}`);
for (const result of failed) {
  const reason = result.error ?? (result.issues.map((issue) => issue.message).join("; ") || "Critérios não atendidos");
  console.log(`- ${result.id}: ${reason} — ${result.ms} ms`);
}
