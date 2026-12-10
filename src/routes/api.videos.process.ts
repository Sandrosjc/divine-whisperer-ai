import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { poolComplete } from "@/lib/provider-pool.server";

const Body = z.object({
  inputMode: z.enum(["link", "file", "prompt", "media_prompt"]),
  goal: z.enum(["privacy", "remix", "creative_remix"]),
  format: z.enum(["vertical", "cinema"]),
  duration: z.number().int().min(10).max(300),
  sourceUrl: z.string().url().max(2048).optional().or(z.literal("")),
  prompt: z.string().trim().max(8000).optional().default(""),
  referenceImageData: z.string().max(4_300_000).optional(),
  action: z.enum(["process", "voice"]).optional(),
  narration: z.string().trim().max(10000).optional(),
});

type TikwmData = {
  title?: string;
  cover?: string;
  play?: string;
  hdplay?: string;
  duration?: number;
};
type TikwmResponse = { code?: number; msg?: string; data?: TikwmData };

function fail(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

function safeUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

type SourcePlatform = "tiktok" | "instagram" | "youtube-shorts" | "unsupported";

function identifySourcePlatform(sourceUrl: string): SourcePlatform {
  const url = new URL(sourceUrl);
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) return "tiktok";
  if (host === "instagram.com" || host.endsWith(".instagram.com")) return "instagram";
  if ((host === "youtube.com" || host.endsWith(".youtube.com")) && /^\/shorts\//.test(url.pathname)) return "youtube-shorts";
  return "unsupported";
}

function unsupportedPlatformMessage(_platform: SourcePlatform): string {
  return "No momento, a extração direta via link está otimizada para TikTok. Para outros temas, use o modo Prompt para gerar o roteiro e cenas de cinema instantaneamente.";
}

async function extractTikTok(sourceUrl: string): Promise<TikwmData> {
  const endpoint = `https://www.tikwm.com/api/?url=${encodeURIComponent(sourceUrl)}`;
  const response = await fetch(endpoint, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`TikWM respondeu HTTP ${response.status}`);
  const payload = (await response.json()) as TikwmResponse;
  if (payload.code !== 0 || !payload.data) throw new Error(payload.msg || "Não foi possível extrair o vídeo pelo TikWM.");
  const videoUrl = safeUrl(payload.data.hdplay) ?? safeUrl(payload.data.play);
  if (!videoUrl) throw new Error("O TikWM não retornou uma URL MP4 HTTPS válida.");
  return { ...payload.data, play: videoUrl, hdplay: videoUrl };
}

async function getBroll(query: string) {
  const key = process.env.PIXABAY_API_KEY;
  if (!key || !query) return [];
  const url = new URL("https://pixabay.com/api/videos/");
  url.searchParams.set("key", key);
  url.searchParams.set("q", query.slice(0, 100));
  url.searchParams.set("video_type", "all");
  url.searchParams.set("safesearch", "true");
  url.searchParams.set("per_page", "4");
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`Pixabay respondeu HTTP ${response.status}`);
  const data = (await response.json()) as { hits?: Array<{ id: number; tags: string; duration: number; pageURL: string; videos?: { medium?: { url: string; width: number; height: number }; large?: { url: string; width: number; height: number } } }> };
  return (data.hits ?? []).slice(0, 4).map((hit) => ({
    id: hit.id,
    title: hit.tags,
    duration: hit.duration,
    pageUrl: hit.pageURL,
    videoUrl: hit.videos?.large?.url ?? hit.videos?.medium?.url ?? null,
    width: hit.videos?.large?.width ?? hit.videos?.medium?.width ?? null,
    height: hit.videos?.large?.height ?? hit.videos?.medium?.height ?? null,
    source: "Pixabay",
  })).filter((item) => item.videoUrl);
}

async function getSounds() {
  const key = process.env.FREESOUND_API_KEY;
  if (!key) return [];
  const queries = ["knife chopping vegetables on wooden cutting board", "food sizzling frying pan close up", "water bubbling boiling pot", "soft cinematic cooking background music"];
  const results = await Promise.all(queries.map(async (query) => {
    const url = new URL("https://freesound.org/apiv2/search/text/");
    url.searchParams.set("query", query);
    url.searchParams.set("fields", "id,name,previews,license,username,duration");
    url.searchParams.set("page_size", "1");
    const response = await fetch(url, {
      headers: { Authorization: `Token ${key}`, Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return [];
    const data = (await response.json()) as { results?: Array<{ id: number; name: string; license: string; username: string; duration: number; previews?: { "preview-hq-mp3"?: string; "preview-lq-mp3"?: string } }> };
    return (data.results ?? []).filter((item) => /creativecommons.org\/(publicdomain\/zero|licenses\/by\/)/i.test(item.license)).map((item) => ({
      id: item.id,
      name: item.name,
      duration: item.duration,
      license: item.license,
      creator: item.username,
      previewUrl: item.previews?.["preview-hq-mp3"] ?? item.previews?.["preview-lq-mp3"] ?? null,
      pageUrl: `https://freesound.org/s/${item.id}/`,
      query,
    }));
  }));
  return results.flat();
}

async function getPexelsBroll(query: string, format: "vertical" | "cinema") {
  const key = process.env.PEXELS_API_KEY;
  if (!key || !query) return [];
  const url = new URL("https://api.pexels.com/videos/search");
  url.searchParams.set("query", query.slice(0, 100));
  url.searchParams.set("per_page", "5");
  url.searchParams.set("orientation", format === "vertical" ? "portrait" : "landscape");
  const response = await fetch(url, { headers: { Authorization: key }, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`Pexels respondeu HTTP ${response.status}`);
  const data = (await response.json()) as { videos?: Array<{ id: number; duration: number; url: string; image?: string; video_files?: Array<{ link: string; width: number; height: number; quality?: string; file_type?: string }> }> };
  return (data.videos ?? []).map((video) => {
    const files = (video.video_files ?? []).filter((file) => file.file_type === "video/mp4" && file.link);
    const best = files.sort((a, b) => (b.width * b.height) - (a.width * a.height))[0];
    return { id: video.id, title: "POV hands in action · Pexels", duration: video.duration, pageUrl: video.url, videoUrl: best?.link ?? null, width: best?.width ?? null, height: best?.height ?? null, source: "Pexels" };
  }).filter((item) => item.videoUrl);
}

function parseAiJson(text: string): Record<string, unknown> {
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("A IA não retornou o roteiro em JSON válido.");
  return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
}

export const Route = createFileRoute("/api/videos/process")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const params = new URL(request.url).searchParams;
        const audio = safeUrl(params.get("audio"));
        const source = safeUrl(params.get("source"));
        if (!source && !audio) return fail(400, "URL de mídia inválida.");
        const allowedHosts = ["tikwm.com", "tiktok.com", "tiktokcdn.com", "tiktokcdn-us.com", "tiktokcdn-eu.com", "tiktokcdn-in.com", "tiktokv.com", "tiktokv.us", "byteoversea.com", "ibytedtos.com", "muscdn.com", "akamaized.net", "cdn.pixabay.com", "videos.pexels.com", "cdn.freesound.org"];
        const allowed = (host: string) => allowedHosts.some((domain) => host === domain || host.endsWith("." + domain));
        const mediaUrl = audio ?? source;
        if (!mediaUrl || (audio && !new URL(audio).hostname.toLowerCase().endsWith("cdn.freesound.org"))) return fail(403, "Host de áudio não autorizado.");
        if (!allowed(new URL(mediaUrl).hostname.toLowerCase())) return fail(403, "Host de mídia não autorizado.");
        try {
          const media = await fetch(mediaUrl, { headers: { Accept: audio ? "audio/mpeg,audio/*;q=0.9,*/*;q=0.8" : "video/mp4,video/*;q=0.9,*/*;q=0.8", "User-Agent": "Mozilla/5.0 ChequettoVideo/1.0" }, signal: AbortSignal.timeout(45000) });
          if (!media.ok) return fail(502, `O CDN do vídeo respondeu HTTP ${media.status}. O link extraído pode ter expirado; tente preparar o projeto novamente.`);
          const finalUrl = safeUrl(media.url);
          if (!finalUrl || !allowed(new URL(finalUrl).hostname.toLowerCase())) return fail(403, "Redirecionamento para host de mídia não autorizado.");
          const contentType = media.headers.get("content-type")?.toLowerCase() ?? "";
          if (audio ? !contentType.startsWith("audio/") : !(contentType.startsWith("video/") || contentType.includes("application/octet-stream"))) return fail(502, `O CDN respondeu com tipo de mídia inesperado (${contentType || "tipo não informado"}).`);
          const length = Number(media.headers.get("content-length") || 0);
          if (length > 150 * 1024 * 1024) return fail(413, "O vídeo excede o limite de 150 MB para renderização no navegador.");
          if (!media.body) return fail(502, "O CDN retornou uma resposta sem arquivo de vídeo.");
          const headers = new Headers({ "Content-Type": contentType.startsWith("video/") || contentType.startsWith("audio/") ? contentType : "application/octet-stream", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
          if (length) headers.set("Content-Length", String(length));
          return new Response(media.body, { headers });
        } catch (error) {
          console.error("[videos] proxy de mídia:", error);
          return fail(502, error instanceof Error ? `Falha ao buscar o vídeo no CDN: ${error.message}` : "Falha inesperada ao buscar o vídeo de origem.");
        }
      },
      POST: async ({ request }) => {
        if (request.headers.get("content-type")?.includes("multipart/form-data")) {
          return fail(415, "O envio de arquivo local ainda não possui armazenamento/processador de mídia configurado no servidor. Use um link de vídeo ou um prompt.");
        }

        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return fail(400, "Dados inválidos para processamento de vídeo.");
        const input = parsed.data;

        if (input.action === "voice") {
          const apiKey = process.env.ELEVENLABS_API_KEY;
          const voiceId = process.env.ELEVENLABS_VOICE_ID;
          if (!apiKey || !voiceId) return fail(503, "Configure ELEVENLABS_API_KEY e ELEVENLABS_VOICE_ID na Vercel para gerar a locução neural.");
          if (!input.narration) return fail(400, "O roteiro de locução está vazio.");
          const speech = await fetch("https://api.elevenlabs.io/v1/text-to-speech/" + encodeURIComponent(voiceId) + "?output_format=mp3_44100_128", {
            method: "POST",
            headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
            body: JSON.stringify({
              text: input.narration,
              model_id: "eleven_multilingual_v2",
              voice_settings: { stability: 0.48, similarity_boost: 0.78, style: 0.18, use_speaker_boost: true, speed: 1.0 },
            }),
            signal: AbortSignal.timeout(90000),
          });
          if (!speech.ok) {
            const detail = (await speech.text().catch(() => "")).replace(/[A-Za-z0-9_\\-.]{24,}/g, "…").slice(0, 220);
            return fail(502, "ElevenLabs não conseguiu gerar a locução (HTTP " + speech.status + "). " + detail);
          }
          const bytes = await speech.arrayBuffer();
          if (!bytes.byteLength) return fail(502, "ElevenLabs retornou um áudio vazio.");
          return new Response(bytes, { headers: { "Content-Type": "audio/mpeg", "Content-Length": String(bytes.byteLength), "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
        }

        let source: TikwmData | null = null;

        if (input.inputMode === "media_prompt" && !input.referenceImageData) return fail(400, "Envie uma imagem de referência junto com o prompt.");
        if (input.inputMode === "link") {
          if (!input.sourceUrl) return fail(400, "Informe a URL do vídeo.");
          let platform: SourcePlatform;
          try {
            platform = identifySourcePlatform(input.sourceUrl);
          } catch {
            return fail(400, "A URL informada é inválida. Cole o endereço completo começando com https://.");
          }
          if (platform !== "tiktok") return fail(422, unsupportedPlatformMessage(platform));

          try {
            source = await extractTikTok(input.sourceUrl);
          } catch (error) {
            return fail(502, error instanceof Error ? error.message : "Falha na extração do vídeo.");
          }
        }

        const videoUrl = source ? safeUrl(source.hdplay) ?? safeUrl(source.play) : null;
        const title = source?.title?.trim() || input.prompt || "Projeto de vídeo Chequetto";
        const cover = safeUrl(source?.cover);
        const extraction = source ? {
          provider: "TikWM",
          title,
          cover,
          videoUrl,
          sourceDuration: source.duration ?? null,
          watermarkFreeSource: true,
        } : null;

        if (input.goal === "privacy") {
          return Response.json({
            status: "ready",
            mode: "privacy",
            videoUrl,
            downloadUrl: videoUrl,
            extraction,
            privacy: {
              sourceExtracted: Boolean(videoUrl),
              metadataRemoval: "not_performed",
              message: "O TikWM forneceu o arquivo-fonte sem marca d'água. A remoção EXIF/QuickTime e a recodificação exigem FFmpeg, que não está configurado neste projeto; nenhum processamento foi declarado como concluído.",
              hash: null,
            },
          }, { headers: { "Cache-Control": "no-store" } });
        }

        const isPromptGeneration = input.inputMode === "prompt" || input.inputMode === "media_prompt";
        const isCreativeRemix = input.goal === "creative_remix" || isPromptGeneration;
        const prompt = [
          isCreativeRemix ? "Crie um vídeo audiovisual original em português brasileiro, com linguagem de cinema hiper-realista, sequência visual coesa e instruções de montagem. Priorize POV/primeira pessoa, mãos reais em ação, close-up macro, textura de alimentos e materiais, iluminação cinematográfica natural, foco seletivo, movimentos de câmera controlados e continuidade física. Não disfarce cópia nem tente contornar detectores." : "Crie um raio-X de gancho e um roteiro de vídeo em português brasileiro.",
          "Retorne APENAS JSON válido com as chaves: originalHook, newHook, trigger, acts (array com title, time, narration, visuals), brollKeywords (array de 2 a 4 palavras-chave).",
          "trigger deve ser exatamente Curiosidade, Choque de Realidade ou Quebra de Padrão.",
          "Estruture 3 atos com duração proporcional ao tempo solicitado. Cada ato deve conter narração completa e fluida, descrição de planos de ação em primeira pessoa e instruções visuais concretas. Para culinária, priorize mãos preparando, fatiando, mexendo, fritando, vapor, textura, empratamento e finalização; para outros temas práticos, mostre mãos executando cada etapa real.",
          "Retorne também narrationFull (texto integral da locução) e brollKeywords (4 a 6 consultas curtas e específicas em inglês para bancos de vídeo).",
          "Não invente dados factuais. Se faltarem fatos, formule uma narrativa criativa sem apresentá-la como informação verificada.",
          ...(isCreativeRemix ? [
            "Use estrutura narrativa própria, novo gancho, locução original em português brasileiro e sugestões de cenas reais com direitos/licenças compatíveis. Escreva buscas que priorizem close-up POV hands cooking, real food preparation, slicing vegetables, sizzling pan, plating, cinematic macro food.",
            "Aplique a identificação visual fixa CHEQUETTO AI em branco com sombra preta, pequena, no canto inferior direito durante todo o vídeo, respeitando margens seguras. A marca identifica a IA que gerou/processou a versão final.",
            "Planeje cartão inicial nos primeiros 3 segundos com o texto exato: CRIADO COM CHEQUETTO AI.",
            "Não solicite nem inclua CPF, CNPJ ou data de nascimento. Não alegue C2PA válido sem manifesto criptograficamente assinado e verificado."
          ] : []),
          `Título/tema de origem: ${title}`,
          `Orientações do usuário: ${input.prompt || "Crie uma sequência hiper-realista de ação prática em primeira pessoa."}`,
          input.referenceImageData ? "Há uma imagem de referência anexada. Use-a como referência visual de composição, objetos, ingredientes, cenário e paleta; não invente que a imagem contém elementos que não aparecem nela." : "",
          `Duração selecionada: ${input.duration} segundos.`,
          `Formato: ${input.format === "cinema" ? "Cinema 16:9. Planeje composição Ambient Blur com fundo desfocado preenchendo o quadro, sem barras pretas." : "Vertical 9:16"}.`,
        ].join("\n");
        const userContent = input.referenceImageData
          ? [{ type: "text" as const, text: prompt }, { type: "image_url" as const, image_url: { url: input.referenceImageData } }]
          : prompt;
        const completion = await poolComplete([
          { role: "system", content: "Você é diretor audiovisual, roteirista e diretor de fotografia especializado em vídeos hiper-realistas POV. Responda somente JSON válido." },
          { role: "user", content: userContent },
        ], 2200, 12000);
        if (!completion) return fail(503, "Nenhum provedor de IA do pool está disponível. Verifique as chaves de IA no ambiente da Vercel.");

        let creative: Record<string, unknown>;
        try {
          creative = parseAiJson(completion.text);
        } catch (error) {
          return fail(502, error instanceof Error ? error.message : "Resposta inválida do provedor de IA.");
        }

        const keywords = Array.isArray(creative.brollKeywords)
          ? creative.brollKeywords.filter((value): value is string => typeof value === "string").slice(0, 4)
          : [title];
        const searchQuery = keywords.join(" ");
        const visualQuery = [searchQuery, "POV hands in action close up cinematic realistic"].filter(Boolean).join(" ");
        const [pixabay, pexels, sounds] = await Promise.all([
          getBroll(visualQuery).catch((error) => { console.error("[videos] Pixabay:", error); return []; }),
          getPexelsBroll(visualQuery, input.format).catch((error) => { console.error("[videos] Pexels:", error); return []; }),
          getSounds().catch((error) => { console.error("[videos] Freesound:", error); return []; }),
        ]);
        const broll = [...pexels, ...pixabay].slice(0, 8);

        return Response.json({
          status: isCreativeRemix ? "plan_ready_for_browser_render" : "ready",
          mode: isPromptGeneration ? "generation" : isCreativeRemix ? "creative_remix" : "remix",
          videoUrl: isCreativeRemix ? null : videoUrl,
          downloadUrl: isCreativeRemix ? null : videoUrl,
          ...(isCreativeRemix ? { authorship: { author: "Chequetto AI", watermark: "CHEQUETTO AI — branca com sombra preta, pequena, canto inferior direito durante todo o vídeo", titleCard: "CRIADO COM CHEQUETTO AI — primeiros 3 segundos", renderStatus: "aguardando renderização no navegador com FFmpeg WebAssembly", c2paStatus: "não aplicado nem verificado: assinatura/manifesto C2PA não configurados", personalDataIncluded: false as const } } : {}),
          extraction,
          creative,
          broll,
          sounds,
          audioStatus: process.env.FREESOUND_API_KEY ? "searched" : "missing_api_key",
          brollStatus: (process.env.PEXELS_API_KEY || process.env.PIXABAY_API_KEY) ? "searched" : "missing_api_key",
          generation: isPromptGeneration ? { engine: "Chequetto POV Cinema", narration: typeof creative.narrationFull === "string" ? creative.narrationFull : "", renderStatus: "aguardando montagem MP4 no navegador" } : undefined,
          provider: completion.provider,
          cinema: input.format === "cinema" ? {
            aspectRatio: "16:9",
            treatment: "Ambient Blur: ampliar o fundo desfocado para preencher o quadro e manter o vídeo principal centralizado, sem barras pretas.",
          } : null,
        }, { headers: { "Cache-Control": "no-store" } });
      },
    },
  },
});
