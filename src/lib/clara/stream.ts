/**
 * Tubo de texto da Clara para o streaming (sem rede, sem banco: puro e testável).
 * Recebe o texto da IA em pedaços de qualquer tamanho e devolve o que o aluno pode ver AGORA:
 *  - segura o bloco técnico <clara_registro> (e qualquer começo dele, mesmo cortado entre dois pedaços);
 *  - limpa marcas de markdown (# no começo da linha, ** e __) como o plainify faz no texto inteiro;
 *  - segura espaços e quebras de linha do fim até chegar mais texto (o aluno nunca vê "lixo" no final).
 */
const TAG = "<clara_registro>";

/** Quantos caracteres do FIM do texto podem ser o começo da tag (ex.: "<clara_re"). */
function partialTagSuffix(text: string): number {
  const max = Math.min(TAG.length - 1, text.length);
  for (let k = max; k > 0; k--) if (text.endsWith(TAG.slice(0, k))) return k;
  return 0;
}

export type TextPipeline = {
  /** Entrega um pedaço da IA; devolve o texto novo que já pode ser mostrado. */
  push(chunk: string): string;
  /** Fim do fluxo: devolve o que ainda faltava mostrar. */
  end(): string;
  /** Texto bruto completo recebido (inclui o bloco técnico), para ler o registro no final. */
  raw(): string;
};

export function createTextPipeline(): TextPipeline {
  let full = "";
  let processed = 0; // até onde do texto bruto já passou pelo limpador
  let atLineStart = true;
  let pendingWs = "";
  let started = false; // nada de espaços ou quebras antes do primeiro caractere visível
  let hold = ""; // começo de marca (#, **, __) que depende do próximo pedaço
  let tagSeen = false;

  function clean(s: string): string {
    let out = "";
    s = hold + s;
    hold = "";
    for (let i = 0; i < s.length;) {
      const c = s[i] as string;
      if (c === "*" || c === "_") {
        if (i + 1 >= s.length) {
          hold = c;
          break;
        }
        if (s[i + 1] === c) {
          i += 2;
          continue;
        }
      }
      if (atLineStart && c === "#") {
        let j = i;
        while (j < s.length && s[j] === "#") j++;
        if (j >= s.length) {
          hold = s.slice(i);
          break;
        }
        let k = j;
        while (k < s.length && s[k] === " ") k++;
        if (k >= s.length) {
          hold = s.slice(i);
          break;
        }
        i = k;
        continue;
      }
      if (c === "\n") {
        pendingWs += c;
        atLineStart = true;
        i++;
        continue;
      }
      if (c === " " || c === "\t") {
        pendingWs += c;
        atLineStart = false;
        i++;
        continue;
      }
      out += (started ? pendingWs.replace(/\n{3,}/g, "\n\n") : "") + c;
      started = true;
      pendingWs = "";
      atLineStart = false;
      i++;
    }
    return out;
  }

  return {
    push(chunk: string): string {
      full += chunk;
      if (!tagSeen && full.indexOf(TAG) >= 0) tagSeen = true;
      const idx = full.indexOf(TAG);
      const safeEnd = idx >= 0 ? idx : full.length - partialTagSuffix(full);
      if (safeEnd <= processed) return "";
      const piece = full.slice(processed, safeEnd);
      processed = safeEnd;
      return clean(piece);
    },
    end(): string {
      let out = "";
      const idx = full.indexOf(TAG);
      if (idx < 0 && processed < full.length) {
        // O que sobrou parecia o começo da tag, mas a tag nunca veio: é texto comum.
        out += clean(full.slice(processed));
        processed = full.length;
      }
      out += hold; // marca solta no fim (ex.: um "*" sozinho)
      hold = "";
      // espaços finais são descartados de propósito
      pendingWs = "";
      return out;
    },
    raw: () => full,
  };
}
