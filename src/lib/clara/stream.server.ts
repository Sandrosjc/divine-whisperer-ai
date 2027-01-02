/**
 * Transforma o fluxo da IA numa resposta HTTP contínua para o aluno.
 * O aluno vê o texto limpo aos poucos; o bloco técnico de registro é lido no fim, validado e gravado por quem chamou.
 * Se a conexão cair no meio, o aluno recebe um aviso gentil e NADA é gravado como resposta da Clara.
 */
import { busyReply } from "@/lib/clara/knowledge";
import { extractRegistro, type Registro } from "@/lib/clara/memory.server";
import { plainify, type ClaraStream } from "@/lib/clara/router.server";
import { createTextPipeline } from "@/lib/clara/stream";

export type StreamDone = {
  clean: string;
  registro: Registro | null;
  tokens: number;
  interrupted: boolean;
};

export function claraStreamResponse(
  stream: ClaraStream,
  onDone: (d: StreamDone) => Promise<void>,
): Response {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const pipe = createTextPipeline();
      let interrupted = false;
      let sent = false;
      const send = (text: string) => {
        if (!text) return;
        sent = true;
        controller.enqueue(enc.encode(text));
      };
      try {
        for await (const chunk of stream.chunks) send(pipe.push(chunk));
      } catch (e) {
        interrupted = true;
        console.error("[clara] fluxo interrompido:", e instanceof Error ? e.message : e);
      }
      send(pipe.end());
      if (interrupted)
        send(
          sent
            ? "\n\n(A conexão caiu no meio da resposta. Pode me perguntar de novo.)"
            : busyReply(),
        );
      else if (!sent) send(busyReply());
      const { clean, registro } = extractRegistro(pipe.raw());
      const tokens = stream.usage?.() ?? stream.inTokens + Math.ceil(pipe.raw().length / 3.6);
      try {
        await onDone({
          clean: plainify(clean),
          registro: interrupted ? null : registro,
          tokens,
          interrupted: interrupted || !sent,
        });
      } catch (e) {
        console.error("[clara] pós-resposta falhou:", e instanceof Error ? e.message : e);
      }
      controller.close();
    },
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
      "X-Clara-Layer": "stream",
    },
  });
}
