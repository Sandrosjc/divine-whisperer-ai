import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const Body = z.object({
  text: z.string().trim().min(1).max(10000),
  voice: z.enum(["francisca", "antonio"]).optional().default("francisca"),
});

function fail(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

function escapeXml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function splitText(value: string, maxLength = 180): string[] {
  const parts: string[] = [];
  let remaining = value.replace(/\\s+/g, " ").trim();
  while (remaining.length > maxLength) {
    let cut = remaining.lastIndexOf(" ", maxLength);
    if (cut < Math.floor(maxLength * 0.55)) cut = maxLength;
    parts.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }
  if (remaining) parts.push(remaining);
  return parts;
}

async function synthesizeAzure(text: string, voice: "francisca" | "antonio") {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION || "brazilsouth";
  if (!key) return null;
  if (!/^[a-z0-9-]+$/i.test(region)) throw new Error("AZURE_SPEECH_REGION inválida.");
  const voiceName = voice === "antonio" ? "pt-BR-AntonioNeural" : "pt-BR-FranciscaNeural";
  const ssml = `<speak version="1.0" xml:lang="pt-BR"><voice name="${voiceName}">${escapeXml(text)}</voice></speak>`;
  const response = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": key,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
      "User-Agent": "Chequetto-AI-Video-Studio",
    },
    body: ssml,
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) throw new Error(`Microsoft Speech respondeu HTTP ${response.status}.`);
  return new Uint8Array(await response.arrayBuffer());
}

async function synthesizeGoogleFallback(text: string) {
  const chunks = splitText(text);
  const audioParts: Uint8Array[] = [];
  for (const chunk of chunks) {
    const url = new URL("https://translate.google.com/translate_tts");
    url.searchParams.set("ie", "UTF-8");
    url.searchParams.set("client", "tw-ob");
    url.searchParams.set("tl", "pt-BR");
    url.searchParams.set("q", chunk);
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 ChequettoAI/1.0", Accept: "audio/mpeg,*/*;q=0.8" },
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`Fallback de áudio respondeu HTTP ${response.status}.`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.length) throw new Error("O serviço de áudio retornou um trecho vazio.");
    audioParts.push(bytes);
  }
  const total = audioParts.reduce((sum, part) => sum + part.length, 0);
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const part of audioParts) { combined.set(part, offset); offset += part.length; }
  return combined;
}

export const Route = createFileRoute("/api/videos/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return fail(400, "Envie o texto da locução e uma voz válida.");
        const { text, voice } = parsed.data;
        try {
          const neuralAudio = await synthesizeAzure(text, voice).catch((error) => {
            console.warn("[videos/tts] Microsoft Neural indisponível; usando fallback:", error instanceof Error ? error.message : "erro");
            return null;
          });
          const audio = neuralAudio ?? await synthesizeGoogleFallback(text);
          if (!audio.length) return fail(502, "Não foi possível gerar a locução.");
          return new Response(audio, {
            headers: {
              "Content-Type": "audio/mpeg",
              "Content-Length": String(audio.length),
              "Content-Disposition": 'inline; filename="chequetto-locucao.mp3"',
              "Cache-Control": "no-store",
              "X-TTS-Provider": neuralAudio ? "Microsoft Azure Neural" : "Google Translate fallback (voz padrão pt-BR)",
            },
          });
        } catch (error) {
          console.error("[videos/tts] synthesis failed:", error);
          return fail(502, error instanceof Error ? error.message : "Falha ao sintetizar a locução.");
        }
      },
    },
  },
});
