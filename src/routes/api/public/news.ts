import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/news")({
  server: { handlers: { GET: async ({ request }) => {
    const { NewsInput, getEditorialNews } = await import("@/lib/news.server");
    const params = new URL(request.url).searchParams;
    const parsed = NewsInput.safeParse({ lang: params.get("lang") ?? "en", category: params.get("category") ?? "top" });
    if (!parsed.success) return Response.json({ error: "invalid_news_query" }, { status: 400 });
    try {
      const result = await getEditorialNews(parsed.data);
      return Response.json(result, { headers: { "Cache-Control": result.items.length ? "public, max-age=60, s-maxage=300, stale-while-revalidate=60" : "public, max-age=30", "X-Content-Type-Options": "nosniff" } });
    } catch { return Response.json({ error: "news_unavailable" }, { status: 503 }); }
  } } },
});
