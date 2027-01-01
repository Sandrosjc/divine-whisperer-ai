/**
 * Lê uma resposta de texto em fluxo e avisa a cada pedaço (para a tela mostrar a Clara "digitando").
 * Se o navegador não suportar leitura em fluxo, devolve o texto inteiro de uma vez (comportamento antigo).
 */
export async function readTextStream(
  res: Response,
  onPartial: (textSoFar: string) => void,
): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return res.text();
  const dec = new TextDecoder();
  let acc = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    acc += dec.decode(value, { stream: true });
    onPartial(acc);
  }
  acc += dec.decode();
  return acc;
}
