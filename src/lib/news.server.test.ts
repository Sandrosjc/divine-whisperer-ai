import { expect, test } from "vitest";
import { fallbackNews, normalizeCategory, parseNewsFeed, safeNewsUrl } from "./news.server";

const feed = {
  name: "Fonte de teste",
  lang: "pt" as const,
  url: "https://example.com/rss.xml",
  hosts: ["example.com"],
};

test("safeNewsUrl accepts only safe HTTPS links from an allowed host", () => {
  expect(safeNewsUrl("https://news.example.com/story?utm_source=test#top", feed.hosts))
    .toBe("https://news.example.com/story");
  expect(safeNewsUrl("http://news.example.com/story", feed.hosts)).toBeNull();
  expect(safeNewsUrl("https://evil.test/story", feed.hosts)).toBeNull();
  expect(safeNewsUrl("https://user:pass@example.com/story", feed.hosts)).toBeNull();
  expect(safeNewsUrl("https://127.0.0.1/story")).toBeNull();
});

test("normalizeCategory maps editorial topics to the supported categories", () => {
  expect(normalizeCategory("economia e mercado")).toBe("economia");
  expect(normalizeCategory("tecnologia e ciência")).toBe("tech");
  expect(normalizeCategory("notícias do Brasil")).toBe("regional");
  expect(normalizeCategory("international affairs")).toBe("mundo");
});

test("parseNewsFeed keeps only valid links from the feed's approved host", () => {
  const xml = `<?xml version="1.0"?>
    <rss><channel>
      <item>
        <title>Notícia válida</title>
        <link>https://example.com/noticia-1?utm_campaign=feed</link>
        <description>Resumo da notícia.</description>
        <category>Brasil</category>
        <pubDate>Mon, 01 Dec 2025 10:00:00 GMT</pubDate>
      </item>
      <item>
        <title>Link externo</title>
        <link>https://outside.test/noticia-2</link>
        <description>Não deve entrar.</description>
      </item>
      <item>
        <title>Link sem HTTPS</title>
        <link>http://example.com/noticia-3</link>
      </item>
    </channel></rss>`;

  const items = parseNewsFeed(xml, feed);
  expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({
    title: "Notícia válida",
    url: "https://example.com/noticia-1",
    source: "Fonte de teste",
    category: "regional",
    summary: "Resumo da notícia.",
    image: null,
  });
});

test("parseNewsFeed rejects oversized or entity-bearing XML", () => {
  expect(parseNewsFeed("<!DOCTYPE rss [<!ENTITY x 'boom'>]><rss/>", feed)).toEqual([]);
  expect(parseNewsFeed("x".repeat(750_001), feed)).toEqual([]);
});


test("fallbackNews displays the real source headline and summary", () => {
  const item = {
    title: "Notícia real publicada hoje",
    summary: "A reportagem informa os principais fatos confirmados pela fonte.",
    source: "Fonte de teste",
    url: "https://example.com/noticia",
    category: "mundo" as const,
    publishedAt: null,
    image: null,
  };
  const result = fallbackNews(item, "pt", 0);
  expect(result.title).toBe(item.title);
  expect(result.paragraphs).toEqual([item.summary]);
  expect(result.analysis).toEqual([]);
  expect(result.editorial).toBe(false);
});
