import { createFileRoute } from "@tanstack/react-router";

type FreesoundResult = {
  id: number;
  name: string;
  duration: number;
  license: string;
  username: string;
  previews?: { "preview-hq-mp3"?: string };
};

function fail(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export const Route = createFileRoute("/api/videos/music")({
  server: {
    handlers: {
      GET: async () => {
        const key = process.env.FREESOUND_API_KEY;
        if (!key) return fail(503, "FREESOUND_API_KEY não configurada.");
        const queries = ["forest birds ambience", "gentle wind in trees nature ambience", "flowing stream water ambience", "birds wind and water forest ambience"];
        const query = queries[Math.floor(Math.random() * queries.length)];
        try {
          const searchUrl = new URL("https://freesound.org/apiv2/search/text/");
          searchUrl.searchParams.set("query", query);
          searchUrl.searchParams.set("filter", 'license:"Creative Commons 0" duration:[60 TO 600]');
          searchUrl.searchParams.set("fields", "id,name,duration,license,previews,username");
          searchUrl.searchParams.set("sort", "score");
          searchUrl.searchParams.set("page_size", "10");
          const response = await fetch(searchUrl, {
            headers: { Authorization: "Token " + key, Accept: "application/json" },
            signal: AbortSignal.timeout(12000),
          });
          if (!response.ok) return fail(502, "O Freesound respondeu HTTP " + response.status + ".");
          const payload = await response.json() as { results?: FreesoundResult[] };
          const candidates = (payload.results ?? []).filter((track) =>
            track.license?.toLowerCase().includes("creativecommons.org/publicdomain/zero") ||
            track.license?.toLowerCase().includes("creative commons 0") ||
            track.license?.toLowerCase() === "cc0",
          );
          if (!candidates.length) return fail(404, "Nenhuma faixa CC0 com a duração solicitada foi encontrada.");
          const track = candidates[Math.floor(Math.random() * Math.min(10, candidates.length))];
          const preview = track.previews?.["preview-hq-mp3"];
          if (!preview) return fail(502, "A faixa escolhida não possui prévia MP3 de alta qualidade.");
          const previewUrl = new URL(preview);
          if (previewUrl.protocol !== "https:" || !/(^|\\.)freesound\\.org$/i.test(previewUrl.hostname)) {
            return fail(502, "O endereço da prévia do Freesound não é válido.");
          }
          const audioResponse = await fetch(previewUrl, {
            headers: { Authorization: "Token " + key },
            signal: AbortSignal.timeout(20000),
          });
          if (!audioResponse.ok) return fail(502, "Não foi possível baixar a prévia da faixa.");
          const bytes = new Uint8Array(await audioResponse.arrayBuffer());
          if (!bytes.length) return fail(502, "O Freesound retornou um arquivo de áudio vazio.");
          return new Response(bytes, {
            headers: {
              "Content-Type": "audio/mpeg",
              "Content-Length": String(bytes.length),
              "Cache-Control": "no-store",
              "X-Track-Name": track.name.replace(/[\\r\\n]/g, " ").slice(0, 180),
              "X-Track-Author": track.username.replace(/[\\r\\n]/g, " ").slice(0, 100),
              "X-Track-License": "Creative Commons 0 (CC0)",
            },
          });
        } catch (error) {
          console.error("[videos/music] Freesound indisponível:", error);
          return fail(502, "Não foi possível carregar uma faixa instrumental do Freesound.");
        }
      },
    },
  },
});
