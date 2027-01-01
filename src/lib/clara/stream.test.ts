import { expect, test } from "vitest";
import { extractRegistro } from "./memory.server";
import { plainify } from "./router.server";
import { createTextPipeline } from "./stream";
import { readTextStream } from "../stream-text";

function run(chunks: string[]) {
  const p = createTextPipeline();
  let out = "";
  for (const c of chunks) out += p.push(c);
  out += p.end();
  return { out, raw: p.raw() };
}
/** Divide o texto em pedaços de tamanhos "aleatórios" mas repetíveis. */
function split(text: string, seed: number): string[] {
  const parts: string[] = [];
  let i = 0;
  let x = seed;
  while (i < text.length) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    const n = 1 + (x % 9);
    parts.push(text.slice(i, i + n));
    i += n;
  }
  return parts;
}

const CORPUS = [
  "Olá! Tudo bem?",
  "Primeiro passo: leia o enunciado.\n\nSegundo passo: resolva.",
  "## Resumo\nA **crase** ocorre quando há __fusão__ de a + a.",
  "Linha 1\n\n\n\nLinha 2 depois de muitas quebras",
  "Conta: 2 * 3 = 6 e 4 * 5 = 20.",
  "Texto com <tag> comum, 3 < 5 e <clara sem fechar",
  'Gabarito: letra C.\n<clara_registro>{"eventos":[{"tipo":"exercicio","acertou":true}],"ponto":"x"}</clara_registro>',
  "   \n\n  Começa com espaços e termina com espaços   \n\n",
  "Acentuação: ação, coração, à, é, ô — tudo certo; emoji 🙂 também.",
];

test("o texto que o aluno vê no streaming é IGUAL ao texto limpo final, para qualquer jeito de cortar os pedaços", () => {
  for (const text of CORPUS) {
    const expected = plainify(extractRegistro(text).clean);
    for (let seed = 1; seed <= 60; seed++) {
      const { out } = run(split(text, seed));
      expect(out, `texto=${JSON.stringify(text)} seed=${seed}`).toBe(expected);
    }
    expect(run([text]).out).toBe(expected); // tudo de uma vez também
  }
});

test("a tag cortada em qualquer ponto nunca vaza para o aluno", () => {
  const text = 'Resposta.<clara_registro>{"ponto":"x"}</clara_registro>';
  for (let cut = 1; cut < text.length; cut++) {
    const { out } = run([text.slice(0, cut), text.slice(cut)]);
    expect(out).toBe("Resposta.");
  }
});

test("começo de tag que nunca vira tag é texto comum e aparece no fim", () => {
  expect(run(["Veja o item <clara"]).out).toBe("Veja o item <clara");
});

test("o texto bruto completo fica disponível para ler o registro", () => {
  const { raw } = run(["Oi.<clara_registro>", '{"ponto":"y"}', "</clara_registro>"]);
  expect(extractRegistro(raw).registro?.ponto).toBe("y");
});

test("leitor do cliente: entrega o texto aos poucos e devolve o total", async () => {
  const enc = new TextEncoder();
  const rs = new ReadableStream<Uint8Array>({
    start(c) {
      for (const p of ["Olá, ", "aluno", "! ✓"]) c.enqueue(enc.encode(p));
      c.close();
    },
  });
  const seen: string[] = [];
  const total = await readTextStream(new Response(rs), (t) => seen.push(t));
  expect(total).toBe("Olá, aluno! ✓");
  expect(seen[0]).toBe("Olá, ");
  expect(seen.at(-1)).toBe("Olá, aluno! ✓");
  expect(seen.length).toBeGreaterThanOrEqual(3);
});

test("leitor do cliente: caractere acentuado cortado entre dois pedaços não quebra", async () => {
  const bytes = new TextEncoder().encode("ação");
  const rs = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(bytes.slice(0, 2)); // corta o "ç" ao meio
      c.enqueue(bytes.slice(2));
      c.close();
    },
  });
  expect(await readTextStream(new Response(rs), () => undefined)).toBe("ação");
});
