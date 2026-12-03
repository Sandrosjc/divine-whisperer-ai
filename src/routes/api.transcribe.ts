import { createFileRoute } from "@tanstack/react-router";
import { authUser } from "@/server/supabase-rest";

const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const KEY_NAME = /^(GROQ(_API)?(_KEYS?)?(_\d+)?|OPENAI(_API)?(_KEYS?)?(_\d+)?|GEMINI(_API)?(_KEYS?)?(_\d+)?|GOOGLE_AI(_API)?(_KEYS?)?(_\d+)?)$/;

function keysFor(prefix: "GROQ" | "OPENAI" | "GEMINI" | "GOOGLE_AI"): string[] {
  return Object.entries(process.env)
    .filter(([name, value]) => !!value && KEY_NAME.test(name) && (name === prefix || name.startsWith(prefix + "_")))
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .flatMap(([, value]) => (value ?? "").split(/[\s,;]+/).map((key) => key.trim().replace(/^Bearer\s+/i, "").replace(/^["'`]|["'`]$/g, "")).filter((key) => key.length > 10));
}

function json(status: number, payload: unknown) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function transcribeWithGroq(file: File, language: string): Promise<string | null> {
  for (const key of keysFor("GROQ")) {
    try {
      const form = new FormData();
      form.append("file", file, file.name || "voice.webm");
      form.append("model", "whisper-large-v3-turbo");
      form.append("response_format", "json");
      if (["pt", "en", "es"].includes(language)) form.append("language", language);
      const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}` },
        body: form,
        signal: AbortSignal.timeout(45000),
      });
      if (!response.ok) {
        console.error("[transcribe] Groq returned", response.status);
        continue;
      }
      const data = await response.json() as { text?: string };
      if (data.text?.trim()) return data.text.trim();
    } catch (error) {
      console.error("[transcribe] Groq request failed:", error instanceof Error ? error.message : "unknown");
    }
  }
  return null;
}

async function transcribeWithGemini(file: File, language: string): Promise<string | null> {
  const keys = [...keysFor("GEMINI"), ...keysFor("GOOGLE_AI")];
  if (!keys.length) return null;
  const bytes = Buffer.from(await file.arrayBuffer()).toString("base64");
  const mimeType = file.type || "audio/webm";
  const instruction = language === "pt"
    ? "Transcreva o áudio fielmente em português brasileiro. Retorne somente as palavras faladas, sem responder ao conteúdo, sem comentários e sem aspas. Preserve nomes e números com cuidado."
    : language === "es"
      ? "Transcribe el audio fielmente en español. Devuelve solo las palabras pronunciadas, sin responder al contenido ni añadir comentarios."
      : "Transcribe the audio faithfully. Return only the spoken words, without answering or adding commentary.";
  for (const key of keys) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: instruction }, { inline_data: { mime_type: mimeType, data: bytes } }] }],
          generationConfig: { temperature: 0 },
        }),
        signal: AbortSignal.timeout(45000),
      });
      if (!response.ok) {
        console.error("[transcribe] Gemini returned", response.status);
        continue;
      }
      const data = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
      const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
      if (text) return text;
    } catch (error) {
      console.error("[transcribe] Gemini request failed:", error instanceof Error ? error.message : "unknown");
    }
  }
  return null;
}

export const Route = createFileRoute("/api/transcribe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
        if (!token || !(await authUser(token))) return json(401, { error: "Sua sessão expirou. Entre novamente." });

        let form: FormData;
        try {
          form = await request.formData();
        } catch {
          return json(400, { error: "Não foi possível ler o áudio enviado." });
        }
        const audio = form.get("audio");
        if (!(audio instanceof File)) return json(400, { error: "Arquivo de áudio não encontrado." });
        if (audio.size < 1000) return json(400, { error: "O áudio está vazio ou muito curto." });
        if (audio.size > MAX_AUDIO_BYTES) return json(413, { error: "O áudio passou de 20 MB. Grave um trecho menor." });

        const rawLanguage = String(form.get("language") ?? "pt").slice(0, 2).toLowerCase();
        const language = ["pt", "en", "es"].includes(rawLanguage) ? rawLanguage : "pt";

        const groqText = await transcribeWithGroq(audio, language);
        if (groqText) return json(200, { text: groqText, provider: "groq" });

        const geminiText = await transcribeWithGemini(audio, language);
        if (geminiText) return json(200, { text: geminiText, provider: "gemini" });

        const hasProvider = keysFor("GROQ").length + keysFor("OPENAI").length + keysFor("GEMINI").length + keysFor("GOOGLE_AI").length > 0;
        return json(503, {
          error: hasProvider
            ? "Os serviços de transcrição estão temporariamente indisponíveis. Tente novamente em instantes."
            : "A transcrição pelo servidor ainda não está configurada. Cadastre uma chave GROQ_API_KEY ou GEMINI_API_KEY no ambiente do servidor e faça o redeploy.",
        });
      },
    },
  },
});
