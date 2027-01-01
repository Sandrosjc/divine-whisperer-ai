import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const Body = z.object({
  query: z.string().trim().min(2).max(300),
  orientation: z.enum(["vertical", "horizontal"]).default("vertical"),
});

function shortEnglishQuery(query: string) {
  const words = query.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z\s]/g, " ").trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 3).join(" ") || "cinematic scene";
}

export const Route = createFileRoute("/api/gerador/midia")({
  server: { handlers: { POST: async ({ request }) => {
    const parsed = Body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Descrição visual inválida." }, { status: 400 });
    const key = process.env["PIXABAY_API_KEY"];
    if (!key) return Response.json({ items: [], fallback: true }, { headers: { "Cache-Control": "no-store" } });
    const url = new URL("https://pixabay.com/api/");
    url.searchParams.set("key", key);
    url.searchParams.set("q", shortEnglishQuery(parsed.data.query));
    url.searchParams.set("image_type", "photo");
    url.searchParams.set("orientation", parsed.data.orientation);
    url.searchParams.set("safesearch", "true");
    url.searchParams.set("per_page", "12");
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error("Pixabay HTTP " + response.status);
      const data = await response.json() as any;
      const items = (data.hits ?? []).map((hit: any) => ({
        id: hit.id, url: hit.largeImageURL ?? hit.webformatURL,
        preview: hit.previewURL, tags: hit.tags,
      })).filter((item: any) => item.url);
      return Response.json({ items, fallback: items.length === 0 }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      console.error("[gerador/midia] Pixabay:", error);
      return Response.json({ items: [], fallback: true }, { headers: { "Cache-Control": "no-store" } });
    }
  } } },
});
