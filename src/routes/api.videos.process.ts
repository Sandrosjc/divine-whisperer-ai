import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { poolComplete } from "@/lib/provider-pool.server";

const Body = z.object({
  inputMode: z.enum(["link", "file", "prompt", "media_prompt"]),
  goal: z.enum(["privacy", "remix", "creative_remix"]),
  format: z.enum(["vertical", "cinema"]),
  duration: z.number().int().min(10).max(300).optional().default(60),
  sourceUrl: z.string().url().max(2048).optional().or(z.literal("")),
  prompt: z.string().trim().max(8000).optional().default(""),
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

async function getBroll(searchTerms: string[]) {
  const key = process.env["PIXABAY_API_KEY"];
  if (!key) {
    console.warn("[videos] PIXABAY_API_KEY não configurada; seguindo sem B-roll.");
    return [];
  }

  // Aceita somente termos curtos em inglês, preservando ações culinárias da receita.
  const normalizedTerms = searchTerms
    .map((term) => term.toLowerCase().replace(/[^a-z ]/g, " ").trim().split(/\s+/).slice(0, 3).join(" "))
    .filter((term) => term && /^[a-z ]+$/.test(term));
  const queries = [...new Set([...normalizedTerms, "cooking food", "chef hands"])];

  for (const query of queries) {
    try {
      const url = new URL("https://pixabay.com/api/videos/");
      url.searchParams.set("key", key);
      url.searchParams.set("q", query);
      url.searchParams.set("video_type", "all");
      url.searchParams.set("safesearch", "true");
      url.searchParams.set("per_page", "4");
      const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!response.ok) {
        console.warn("[videos] Pixabay HTTP " + response.status + " para " + query);
        continue;
      }
      const data = (await response.json()) as { hits?: Array<{ id: number; tags: string; duration: number; pageURL: string; videos?: { medium?: { url: string; width: number; height: number }; large?: { url: string; width: number; height: number } } }> };
      const clips = (data.hits ?? []).slice(0, 4).map((hit) => ({
        id: hit.id, title: hit.tags, duration: hit.duration, pageUrl: hit.pageURL,
        videoUrl: hit.videos?.large?.url ?? hit.videos?.medium?.url ?? null,
        width: hit.videos?.large?.width ?? hit.videos?.medium?.width ?? null,
        height: hit.videos?.large?.height ?? hit.videos?.medium?.height ?? null,
        source: "Pixabay",
      })).filter((item) => item.videoUrl);
      if (clips.length) return clips;
    } catch (error) {
      // Oscilações/timeout do Pixabay nunca interrompem a preparação do roteiro.
      console.warn("[videos] Pixabay indisponível para " + query, error);
    }
  }
  return [];
}

async function getSounds() {
  const key = process.env["FREESOUND_API_KEY"];
  if (!key) return [];
  const queries = ["cinematic whoosh", "cinematic riser", "dramatic impact"];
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
    return (data.results ?? []).map((item) => ({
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
        const source = safeUrl(new URL(request.url).searchParams.get("source"));
        if (!source) return fail(400, "URL de mídia inválida.");
        const allowedHosts = ["tikwm.com", "tiktok.com", "tiktokcdn.com", "tiktokcdn-us.com", "tiktokcdn-eu.com", "tiktokcdn-in.com", "tiktokv.com", "tiktokv.us", "byteoversea.com", "ibytedtos.com", "muscdn.com", "akamaized.net"];
        const allowed = (host: string) => allowedHosts.some((domain) => host === domain || host.endsWith("." + domain));
        if (!allowed(new URL(source).hostname.toLowerCase())) return fail(403, "Host de mídia não autorizado.");
        try {
          const media = await fetch(source, { headers: { Accept: "video/mp4,video/*;q=0.9,*/*;q=0.8", "User-Agent": "Mozilla/5.0 ChequettoVideo/1.0" }, signal: AbortSignal.timeout(45000) });
          if (!media.ok) return fail(502, `O CDN do vídeo respondeu HTTP ${media.status}. O link extraído pode ter expirado; tente preparar o projeto novamente.`);
          const finalUrl = safeUrl(media.url);
          if (!finalUrl || !allowed(new URL(finalUrl).hostname.toLowerCase())) return fail(403, "Redirecionamento para host de mídia não autorizado.");
          const contentType = media.headers.get("content-type")?.toLowerCase() ?? "";
          if (!(contentType.startsWith("video/") || contentType.includes("application/octet-stream"))) return fail(502, `O CDN respondeu com conteúdo que não é vídeo (${contentType || "tipo não informado"}). O link pode ter expirado ou retornado uma página de bloqueio.`);
          const length = Number(media.headers.get("content-length") || 0);
          if (length > 150 * 1024 * 1024) return fail(413, "O vídeo excede o limite de 150 MB para renderização no navegador.");
          if (!media.body) return fail(502, "O CDN retornou uma resposta sem arquivo de vídeo.");
          const headers = new Headers({ "Content-Type": contentType.startsWith("video/") ? contentType : "application/octet-stream", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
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

        let source: TikwmData | null = null;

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

        const isCreativeRemix = input.goal === "creative_remix";
        const isHandsOnPrompt = input.inputMode === "prompt" || input.inputMode === "media_prompt";
        const prompt = [
          isCreativeRemix ? "Crie uma edição audiovisual criativa substancial e autoral em português brasileiro, com cortes e ritmo diferentes, enquadramento e proposta narrativa próprios. Não disfarce cópia nem tente contornar detectores." : "Crie um raio-X de gancho e um roteiro de vídeo em português brasileiro.",
          "Retorne APENAS JSON válido com as chaves: originalHook, newHook, trigger, acts (array com title, time, narration, visuals), brollKeywords (array de 2 a 4 termos curtos em inglês, com no máximo 3 palavras cada).",
          "trigger deve ser exatamente Curiosidade, Choque de Realidade ou Quebra de Padrão.",
          "Estruture 3 atos: Ato 1 (0-15s, gancho), Ato 2 (15-45s, desenvolvimento com fatos verificáveis, sem inventar fatos), Ato 3 (45s até o final do vídeo, clímax e CTA).",
          "Não invente dados factuais. Se faltarem fatos, formule uma narrativa criativa sem apresentá-la como informação verificada.",
          ...(isHandsOnPrompt ? [
            "Para os modos Prompt e Imagem/vídeo + Prompt, priorize palavras-chave de B-roll hiper-realistas com ações manuais e culinárias em primeira pessoa (POV): hands preparing food, chef slicing ingredients, culinary close up, cooking artisan. Prefira close-ups das mãos, ingredientes, utensílios e etapas reais de preparo, evitando cenas genéricas quando o tema for culinária."
          ] : []),
          ...(isCreativeRemix ? [
            "Use estrutura narrativa própria, novo gancho, narração original quando habilitada, proposta de cortes e ritmo, e sugestões de cenas de apoio com direitos/licenças compatíveis.",
            "Aplique a identificação visual fixa no alto do vídeo, centralizada e próxima à borda superior, durante toda a reprodução: primeira linha exata “Created by” e segunda linha exata “Chequetto.online”. Não use português nessa assinatura.",
            "Se houver cartão inicial, use as duas linhas exatas “Created by” e “Chequetto.online”, posicionadas no alto do vídeo.",
            "Não solicite nem inclua CPF, CNPJ ou data de nascimento. Não alegue C2PA válido sem manifesto criptograficamente assinado e verificado."
          ] : []),
          `Título/tema de origem: ${title}`,
          `Orientações do usuário: ${input.prompt || "Remodele o conteúdo com ritmo forte e clareza."}`,
          `Duração: ${isCreativeRemix ? "usar o vídeo original completo e preservar exatamente sua duração, sem cortes por tempo selecionado" : `${input.duration} segundos`}.`,
          `Formato: ${input.format === "cinema" ? "Cinema 16:9 com moldura Chequetto fixa nas laterais e vídeo principal centralizado na abertura da arte, preservando a proporção." : "Vertical 9:16"}.`,
        ].join("\n");
        let creative: Record<string, unknown> | null = null;
        let provider = "fallback";
        for (let attempt = 1; attempt <= 3; attempt++) {
          const completion = await poolComplete([
            { role: "system", content: "Você é roteirista e estrategista audiovisual. Responda somente JSON válido." },
            { role: "user", content: prompt },
          ], 1800, 10000);
          if (!completion) {
            console.warn(`[videos] Pool sem resposta de IA na tentativa ${attempt}/3.`);
            continue;
          }
          try {
            creative = parseAiJson(completion.text);
            provider = completion.provider;
            break;
          } catch (error) {
            console.warn(`[videos] JSON inválido da IA na tentativa ${attempt}/3:`, error);
          }
        }
        if (!creative) {
          console.warn("[videos] As 3 tentativas falharam; usando roteiro mínimo para não bloquear a renderização.");
          creative = { acts: [], brollKeywords: ["cooking", "kitchen"] };
        }

        const keywords = Array.isArray(creative["brollKeywords"])
          ? creative["brollKeywords"].filter((value): value is string => typeof value === "string").slice(0, 4)
          : [];
        const searchTerms = keywords.length ? keywords : ["cooking hands", "culinary preparation", "delicious food"];
        const [broll, sounds] = await Promise.all([
          getBroll(searchTerms),
          getSounds().catch((error) => {
            console.error("[videos] Freesound:", error);
            return [];
          }),
        ]);

        return Response.json({
          status: isCreativeRemix ? "plan_ready_for_browser_render" : "ready",
          mode: isCreativeRemix ? "creative_remix" : "remix",
          videoUrl: isCreativeRemix ? null : videoUrl,
          downloadUrl: isCreativeRemix ? null : videoUrl,
          ...(isCreativeRemix ? { authorship: { author: "Chequetto AI", watermark: "Created by / Chequetto.online — no alto, centralizada, durante todo o vídeo", titleCard: "Created by / Chequetto.online — no alto", renderStatus: "aguardando renderização no navegador com FFmpeg WebAssembly", c2paStatus: "não aplicado nem verificado: assinatura/manifesto C2PA não configurados", personalDataIncluded: false as const } } : {}),
          extraction,
          creative,
          broll,
          sounds,
          audioStatus: process.env["FREESOUND_API_KEY"] ? "searched" : "missing_api_key",
          brollStatus: process.env["PIXABAY_API_KEY"] ? "searched" : "missing_api_key",
          provider,
          cinema: input.format === "cinema" ? {
            aspectRatio: "16:9",
            treatment: "Moldura Chequetto fixa nas laterais; vídeo Cinema 16:9 centralizado na janela central, sem deformação ou corte.",
          } : null,
        }, { headers: { "Cache-Control": "no-store" } });
      },
    },
  },
});
