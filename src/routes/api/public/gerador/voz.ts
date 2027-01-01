import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const Body = z.object({
  text: z.string().trim().min(1).max(1800),
  voice: z.string().default("Kore"),
  style: z.enum(["calmo", "animado", "professor", "chef", "narrador"]).default("narrador"),
});

function ssml(text: string, style: string) {
  const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const rate = style === "animado" ? "+8%" : style === "calmo" ? "-8%" : "0%";
  return `<speak version="1.0" xml:lang="pt-BR"><voice xml:lang="pt-BR" name="pt-BR-AntonioNeural"><prosody rate="${rate}">${escaped}</prosody></voice></speak>`;
}

async function azureSpeech(text: string, style: string) {
  const key = process.env["AZURE_SPEECH_KEY"];
  const region = process.env["AZURE_SPEECH_REGION"];
  if (!key || !region) return null;
  const response = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": key,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
      "User-Agent": "ChequettoAI",
    },
    body: ssml(text, style),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error("Azure Speech HTTP " + response.status);
  const audio = await response.arrayBuffer();
  if (audio.byteLength < 100) throw new Error("Azure Speech retornou áudio vazio.");
  return new Response(audio, { headers: { "Content-Type": "audio/mpeg", "Content-Disposition": 'attachment; filename="cena.mp3"', "Cache-Control": "no-store" } });
}

async function googleTranslateSpeech(text: string) {
  const chunks = text.match(/.{1,180}(?:\s|$)/g) ?? [text];
  const audioParts: Uint8Array[] = [];
  for (const chunk of chunks) {
    const url = new URL("https://translate.google.com/translate_tts");
    url.searchParams.set("ie", "UTF-8");
    url.searchParams.set("client", "tw-ob");
    url.searchParams.set("tl", "pt-BR");
    url.searchParams.set("q", chunk.trim());
    const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error("Google Translate TTS HTTP " + response.status);
    const part = new Uint8Array(await response.arrayBuffer());
    if (part.byteLength < 100) throw new Error("Google Translate retornou áudio vazio.");
    audioParts.push(part);
  }
  const size = audioParts.reduce((total, part) => total + part.length, 0);
  const joined = new Uint8Array(size);
  let offset = 0;
  for (const part of audioParts) { joined.set(part, offset); offset += part.length; }
  return new Response(joined, { headers: { "Content-Type": "audio/mpeg", "Content-Disposition": 'attachment; filename="cena.mp3"', "Cache-Control": "no-store" } });
}

export const Route = createFileRoute("/api/public/gerador/voz")({
  server: { handlers: { POST: async ({ request }) => {
    const parsed = Body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Texto inválido." }, { status: 400 });
    try {
      const azure = await azureSpeech(parsed.data.text, parsed.data.style);
      if (azure) return azure;
    } catch (error) {
      console.warn("[gerador/voz] Azure indisponível; usando fallback:", error);
    }
    try {
      return await googleTranslateSpeech(parsed.data.text);
    } catch (error) {
      console.error("[gerador/voz] Fallback de voz indisponível:", error);
      return Response.json({ error: "Não foi possível gerar o áudio. Tente novamente." }, { status: 502 });
    }
  } } },
});
