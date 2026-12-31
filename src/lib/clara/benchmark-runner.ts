import { BENCHMARK_CASES, type BenchmarkCategory } from "./benchmark-cases";
import {
  scoreBenchmarkCase,
  summarizeBenchmark,
  type BenchmarkScoreResult,
  type BenchmarkSummary,
} from "./benchmark-score";

export type BenchmarkRunnerOptions = {
  categories?: BenchmarkCategory[];
  limit?: number;
  ask: (prompt: string) => Promise<string>;
};

export type BenchmarkRunReport = {
  summary: BenchmarkSummary;
  results: Array<BenchmarkScoreResult & {
    prompt: string;
    answerPreview: string;
    ms: number;
    error?: string;
  }>;
};

export async function runClaraBenchmark(
  options: BenchmarkRunnerOptions,
): Promise<BenchmarkRunReport> {
  const selected = BENCHMARK_CASES
    .filter((testCase) => !options.categories || options.categories.includes(testCase.category))
    .slice(0, options.limit === undefined ? undefined : Math.max(0, options.limit));

  const results: BenchmarkRunReport["results"] = [];

  for (const testCase of selected) {
    const startedAt = Date.now();
    try {
      const answer = await options.ask(testCase.prompt);
      const ms = Date.now() - startedAt;
      const scored = scoreBenchmarkCase(testCase, answer, Boolean(testCase.mustRequireSearch));
      results.push({
        ...scored,
        prompt: testCase.prompt,
        answerPreview: answer.slice(0, 180),
        ms,
      });
    } catch (error) {
      const ms = Date.now() - startedAt;
      const message = error instanceof Error ? error.message : String(error);
      const issue = testCase.mustRequireSearch
        ? { code: "missing_source" as const, message }
        : testCase.mustRequireCalc
          ? { code: "calc_mismatch" as const, message }
          : undefined;
      const scored = scoreBenchmarkCase(testCase, "", Boolean(testCase.mustRequireSearch));
      results.push({
        ...scored,
        ok: false,
        issues: issue ? [issue] : scored.issues,
        prompt: testCase.prompt,
        answerPreview: message.slice(0, 180),
        ms,
        error: message,
      });
    }
  }

  return { summary: summarizeBenchmark(results), results };
}
