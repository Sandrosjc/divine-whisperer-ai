import { verifyClaraAnswer, type VerificationIssue } from "./verify";
import type { BenchmarkCase, BenchmarkCategory } from "./benchmark-cases";

export type BenchmarkScoreResult = {
  id: string;
  category: BenchmarkCategory;
  ok: boolean;
  issues: VerificationIssue[];
};

export type BenchmarkSummary = {
  total: number;
  passed: number;
  failed: number;
  scorePct: number;
  byCategory: Record<BenchmarkCategory, { total: number; passed: number; scorePct: number }>;
};

const CATEGORIES: BenchmarkCategory[] = [
  "matematica",
  "logica",
  "ciencia",
  "interpretacao",
  "pesquisa",
  "problemas_reais",
];

export function scoreBenchmarkCase(
  testCase: BenchmarkCase,
  answer: string,
  hadSearch = false,
): BenchmarkScoreResult {
  const verification = verifyClaraAnswer(answer, {
    ...(testCase.expectedNumbers ? { expectedNumbers: testCase.expectedNumbers } : {}),
    hadSearch,
    requireBusinessFactors: testCase.category === "problemas_reais" && /1\\.?000\\s*m²|pouco dinheiro/i.test(testCase.prompt),
  });

  return {
    id: testCase.id,
    category: testCase.category,
    ok: verification.ok,
    issues: verification.issues,
  };
}

export function summarizeBenchmark(results: BenchmarkScoreResult[]): BenchmarkSummary {
  const total = results.length;
  const passed = results.filter((result) => result.ok).length;
  const failed = total - passed;
  const pct = (count: number, denominator: number) =>
    denominator === 0 ? 0 : Math.round((count / denominator) * 1000) / 10;

  const byCategory = Object.fromEntries(
    CATEGORIES.map((category) => {
      const categoryResults = results.filter((result) => result.category === category);
      const categoryPassed = categoryResults.filter((result) => result.ok).length;
      return [
        category,
        {
          total: categoryResults.length,
          passed: categoryPassed,
          scorePct: pct(categoryPassed, categoryResults.length),
        },
      ];
    }),
  ) as BenchmarkSummary["byCategory"];

  return { total, passed, failed, scorePct: pct(passed, total), byCategory };
}
