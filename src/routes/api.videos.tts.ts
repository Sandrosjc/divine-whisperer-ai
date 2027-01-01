import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const Body = z.object({
  text: z.string().trim().min(1).max(10000),
});

function fail(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

async function synthesizeElevenLabs(text: string) {
  const apiKey = process.env["ELEVENLABS_API_KEY"];
  const voiceId = process.env["ELEVENLABS_VOICE_ID"];
  if (!apiKey || !voiceId) {
    throw new Error("A voz neural da Clara não está configurada. Verifique ELEVENLABS_API_KEY e ELEVENLABS_VOICE_ID na Vercel.");
  }

  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        language_code: "por",
        voice_settings: {
          stability: 0.58,
          similarity_boost: 0.82,
          style: 0.18,
          use_speaker_boost: true,
        },
      }),
      signal: AbortSignal.timeout(45000),
    },
  );

  if (!response.ok) {
    const detail = (await response.text().catch(() => "")).slice(0, 300);
    console.error("[videos/tts] ElevenLabs respondeu", response.status, detail);
    throw new Error(`ElevenLabs não conseguiu gerar a voz (HTTP ${response.status}).`);
  }

  const audio = new Uint8Array(await response.arrayBuffer());
  if (!audio.length) throw new Error("ElevenLabs retornou um áudio vazio.");
  return audio;
}

export const Route = createFileRoute("/api/videos/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return fail(400, "Envie o texto da locução.");
        try {
          const audio = await synthesizeElevenLabs(parsed.data.text);
          return new Response(audio, {
            headers: {
              "Content-Type": "audio/mpeg",
              "Content-Length": String(audio.length),
              "Content-Disposition": 'inline; filename="chequetto-clara.mp3"',
              "Cache-Control": "no-store",
              "X-TTS-Provider": "ElevenLabs Neural",
            },
          });
        } catch (error) {
          console.error("[videos/tts] synthesis failed:", error);
          return fail(502, error instanceof Error ? error.message : "Falha ao sintetizar a voz da Clara.");
        }
      },
    },
  },
});
