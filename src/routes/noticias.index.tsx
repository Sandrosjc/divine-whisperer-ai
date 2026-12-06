import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, Newspaper } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { readEditorialNews } from "@/lib/news.functions";
import type { EditorialItem, NewsCategory, NewsLang } from "@/lib/news.server";

const LANGS = ["en", "pt", "es", "fr", "de", "it"] as const;
const EDITIONS = ["🇺🇸 English", "🇧🇷 Português", "🇪🇸 Español", "🇫🇷 Français", "🇩🇪 Deutsch", "🇮🇹 Italiano"];
const EDITION_PATHS: Record<NewsLang, string> = { en: "/news/usa", pt: "/jornal/brasil", es: "/noticias/espana", fr: "/actualites/france", de: "/nachrichten/deutschland", it: "/notizie/italia" };
const BASE = "https://www.chequetto.online";
const COPY = {
  en: { title: "Chequetto World News", description: "World, regional, economy and technology news with source links and transparent editorial context.", top: "Top Stories", regional: "Regional", mundo: "World", economia: "Economy & Future", tech: "Technology", analysis: "✦ What is at stake", credit: "Based on facts reported by", debate: "✦ Discuss with Chequetto AI", home: "Back to chat", ad: "Advertisement", empty: "No verified reports are available in this section right now.", fallback: "Source available · editorial unavailable", ai: "AI-assisted editorial curation", date: "Source publication", prompt: "Respond in English. Discuss this news report using its source:", footer: "Chequetto Journal", refresh: "Refresh news", refreshing: "Updating…" },
  pt: { title: "Jornal Chequetto", description: "Notícias do mundo, regionais, economia e tecnologia com fontes e contexto editorial transparente.", top: "Principais notícias", regional: "Regional", mundo: "Mundo", economia: "Economia & Futuro", tech: "Tecnologia", analysis: "✦ O que está em jogo", credit: "Apuração com base em fatos reportados por", debate: "✦ Debater com Chequetto AI", home: "Voltar ao chat", ad: "Publicidade", empty: "Nenhuma reportagem verificada está disponível nesta seção agora.", fallback: "Fonte disponível · redação indisponível", ai: "Curadoria editorial assistida por IA", date: "Publicação da fonte", prompt: "Responda em português. Vamos debater esta notícia consultando sua fonte:", footer: "Jornal Chequetto", refresh: "Atualizar notícias", refreshing: "Atualizando…" },
  es: { title: "Chequetto Noticias del Mundo", description: "Noticias del mundo, regionales, economía y tecnología con fuentes y contexto editorial transparente.", top: "Noticias destacadas", regional: "Regional", mundo: "Mundo", economia: "Economía y Futuro", tech: "Tecnología", analysis: "✦ Lo que está en juego", credit: "Basado en hechos publicados por", debate: "✦ Debatir con Chequetto AI", home: "Volver al chat", ad: "Publicidad", empty: "No hay reportajes verificados disponibles en esta sección ahora.", fallback: "Fuente disponible · redacción no disponible", ai: "Curaduría editorial asistida por IA", date: "Publicación de la fuente", prompt: "Responde en español. Debatamos esta noticia consultando su fuente:", footer: "Diario Chequetto", refresh: "Actualizar noticias", refreshing: "Actualizando…" },
  fr: { title: "Chequetto Actualités du Monde", description: "Actualités mondiales, régionales, économie et technologie avec sources et contexte éditorial transparent.", top: "À la une", regional: "Régional", mundo: "Monde", economia: "Économie et Avenir", tech: "Technologie", analysis: "✦ Les enjeux", credit: "Sur la base des faits rapportés par", debate: "✦ Discuter avec Chequetto AI", home: "Retour au chat", ad: "Publicité", empty: "Aucun reportage vérifié n'est disponible dans cette rubrique actuellement.", fallback: "Source disponible · rédaction indisponible", ai: "Curation éditoriale assistée par IA", date: "Publication de la source", prompt: "Réponds en français. Discutons de cette actualité en consultant sa source :", footer: "Journal Chequetto", refresh: "Actualiser", refreshing: "Mise à jour…" },
  de: { title: "Chequetto Weltnachrichten", description: "Welt, Region, Wirtschaft und Technologie mit Quellen und transparentem redaktionellem Kontext.", top: "Schlagzeilen", regional: "Regional", mundo: "Welt", economia: "Wirtschaft und Zukunft", tech: "Technologie", analysis: "✦ Was auf dem Spiel steht", credit: "Auf Grundlage der berichteten Fakten von", debate: "✦ Mit Chequetto AI diskutieren", home: "Zurück zum Chat", ad: "Werbung", empty: "Derzeit sind in dieser Rubrik keine verifizierten Berichte verfügbar.", fallback: "Quelle verfügbar · Redaktion nicht verfügbar", ai: "KI-gestützte redaktionelle Zusammenstellung", date: "Veröffentlichung der Quelle", prompt: "Antworte auf Deutsch. Diskutieren wir diese Nachricht anhand ihrer Quelle:", footer: "Chequetto Zeitung", refresh: "Nachrichten aktualisieren", refreshing: "Wird aktualisiert…" },
  it: { title: "Chequetto Notizie dal Mondo", description: "Notizie mondiali, regionali, economia e tecnologia con fonti e contesto editoriale trasparente.", top: "In primo piano", regional: "Regionale", mundo: "Mondo", economia: "Economia e Futuro", tech: "Tecnologia", analysis: "✦ La posta in gioco", credit: "Sulla base dei fatti riportati da", debate: "✦ Discuti con Chequetto AI", home: "Torna alla chat", ad: "Pubblicità", empty: "Al momento non sono disponibili reportage verificati in questa sezione.", fallback: "Fonte disponibile · redazione non disponibile", ai: "Curatela editoriale assistita da IA", date: "Pubblicazione della fonte", prompt: "Rispondi in italiano. Discutiamo questa notizia consultando la fonte:", footer: "Giornale Chequetto", refresh: "Aggiorna notizie", refreshing: "Aggiornamento…" },
};
function isLang(value: unknown): value is NewsLang { return LANGS.some(l => l === value); }
function isCategory(value: unknown): value is NewsCategory { return ["top", "regional", "mundo", "economia", "tech"].some(c => c === value); }
function newsQuery(lang: NewsLang, category: NewsCategory) {
  return queryOptions({ queryKey: ["editorial-news", lang, category], queryFn: () => readEditorialNews({ data: { lang, category } }), staleTime: 5 * 60_000, refetchInterval: 5 * 60_000, refetchOnWindowFocus: true });
}
function editionUrl(lang: NewsLang) { return `${BASE}/noticias?lang=${lang}`; }
export const Route = createFileRoute("/noticias/")({
  validateSearch: (search: Record<string, unknown>): { lang?: string; category?: string } => ({ ...(typeof search["lang"] === "string" ? { lang: search["lang"] } : {}), ...(typeof search["category"] === "string" ? { category: search["category"] } : {}) }),
  loaderDeps: ({ search }) => ({ lang: isLang(search.lang) ? search.lang : "en", category: isCategory(search.category) ? search.category : "top" }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(newsQuery(deps.lang, deps.category)),
  head: ({ loaderData }) => {
    const lang = loaderData?.lang ?? "en", category = loaderData?.category ?? "top", t = COPY[lang];
    const url = editionUrl(lang) + (category !== "top" ? `&category=${category}` : "");
    const title = category === "top" ? t.title : `${t[category]} — ${t.title}`;
    const image = loaderData?.items.find(i => i.editorial && i.image)?.image;
    return {
      meta: [{ title }, { name: "description", content: t.description }, { property: "og:title", content: title }, { property: "og:description", content: t.description }, { property: "og:type", content: "website" }, { property: "og:url", content: url }, { name: "twitter:card", content: image ? "summary_large_image" : "summary" }, ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : [])],
      links: [{ rel: "canonical", href: url }, ...LANGS.map(l => ({ rel: "alternate", hrefLang: l, href: editionUrl(l) + (category !== "top" ? `&category=${category}` : "") })), { rel: "alternate", hrefLang: "x-default", href: `${BASE}/noticias` + (category !== "top" ? `?category=${category}` : "") }],
      scripts: [{ type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@graph": [
        { "@type": "NewsMediaOrganization", "@id": `${BASE}/noticias#organization`, name: "Jornal Chequetto", url: `${BASE}/noticias` },
        { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Chequetto", item: `${BASE}/` }, { "@type": "ListItem", position: 2, name: t.title, item: url }] },
        ...(loaderData?.items.filter(i => i.editorial).map(item => ({ "@type": "NewsArticle", "@id": `${url}#${item.id}`, url: `${url}#${item.id}`, headline: item.title, articleBody: item.paragraphs.join("\n\n"), inLanguage: lang, isBasedOn: item.url, publisher: { "@id": `${BASE}/noticias#organization` }, ...(item.image ? { image: item.image } : {}) })) ?? []),
      ] }).replace(/</g, "\\u003c") }],
    };
  },
  component: NewsPage,
});
function AdSpace({ label }: { label: string }) {
  return <aside aria-label={label} className="my-6 flex h-[90px] w-full items-center justify-center border-y border-border bg-secondary/40 text-xs uppercase text-muted-foreground sm:h-[120px]">{label}</aside>;
}
function NewsStory({ item, lang, lead = false }: { item: EditorialItem; lang: NewsLang; lead?: boolean }) {
  const t = COPY[lang];
  const topic = `${t.prompt}\n${item.title}\n${item.paragraphs.join("\n\n")}\n${item.url}`.slice(0, 1900);
  return <article id={item.id} className={lead ? "grid gap-8 border-b border-border py-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]" : "flex h-full min-w-0 flex-col rounded-lg border border-border bg-card p-5"}>
    <div className="min-w-0">
      <p className="mb-3 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold uppercase text-muted-foreground"><span>{t[item.category]}</span><span>{item.editorial ? t.ai : t.fallback}</span></p>
      {item.image && <img src={item.image} alt="" referrerPolicy="no-referrer" className="mb-4 aspect-[16/9] w-full rounded-lg object-cover" loading={lead ? "eager" : "lazy"} />}
      <h2 className={lead ? "break-words font-display text-3xl font-bold leading-tight sm:text-5xl" : "break-words font-display text-2xl font-bold leading-snug"}>{item.title}</h2>
      <div className="mt-4 space-y-3 text-base leading-7">{item.paragraphs.map((p, index) => <p key={index}>{p}</p>)}</div>
      {item.publishedAt && <p className="mt-4 text-xs text-muted-foreground">{t.date}: <time dateTime={item.publishedAt}>{new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(item.publishedAt))} UTC</time></p>}
    </div>
    <div className={lead ? "border-t border-border pt-5 lg:border-l lg:border-t-0 lg:pl-8" : "mt-5 flex flex-1 flex-col border-t border-border pt-4"}>
      {item.editorial && <><h3 className="text-base font-bold text-foreground">{t.analysis}</h3>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6">{item.analysis.map((point, index) => <li key={index}>{point}</li>)}</ul></>}
      <p className="mt-5 break-words text-sm leading-6 text-muted-foreground">{t.credit} <a href={item.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-foreground underline underline-offset-4">{item.source}<ArrowUpRight className="ml-1 inline" size={13} /></a>.</p>
      <Button asChild variant="outline" className="mt-5 h-auto min-h-11 w-full whitespace-normal text-left"><Link to="/" search={{ news_topic: topic, news_lang: lang }}>{t.debate}</Link></Button>
    </div>
  </article>;
}
function NewsPage() {
  const search = Route.useSearch();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const lang = isLang(search.lang) ? search.lang : "en", category = isCategory(search.category) ? search.category : "top";
  const { data } = useSuspenseQuery(newsQuery(lang, category));
  const t = COPY[lang], lead = data.items[0];
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return <main lang={lang} className="min-h-screen bg-background px-4 pb-12 text-foreground sm:px-8">
    <div className="mx-auto max-w-6xl">
      <header className="border-b-2 border-foreground py-5">
        <div className="flex flex-wrap items-center justify-between gap-4"><Link to="/" className="flex items-center gap-2 text-sm font-semibold"><Logo size={30} />Chequetto</Link><Button asChild variant="ghost"><Link to="/"><ArrowLeft size={16} />{t.home}</Link></Button></div>
        <h1 className="my-6 flex items-start gap-3 break-words font-display text-4xl font-bold leading-tight sm:text-6xl"><Newspaper className="mt-2 shrink-0 text-gold" size={28} />{t.title}</h1>
        <nav aria-label={t.title} className="flex flex-wrap gap-2">{LANGS.map((l, index) => <Button asChild key={l} size="sm" variant={l === lang ? "default" : "outline"}><a href={EDITION_PATHS[l]} aria-current={l === lang ? "page" : undefined} lang={l}>{EDITIONS[index]}</a></Button>)}</nav>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4"><nav aria-label={t.top} className="flex flex-wrap gap-2">{(["top", "regional", "mundo", "economia", "tech"] as const).map(c => <Button asChild key={c} variant={c === category ? "secondary" : "ghost"} size="sm"><Link to="/noticias" search={{ lang, category: c }} aria-current={c === category ? "page" : undefined}>{t[c]}</Link></Button>)}</nav><Button variant="outline" size="sm" disabled={refreshing} onClick={async () => { setRefreshing(true); try { await queryClient.invalidateQueries({ queryKey: ["editorial-news", lang, category], exact: true }); await queryClient.refetchQueries({ queryKey: ["editorial-news", lang, category], exact: true }); } finally { setRefreshing(false); } }}>{refreshing ? t.refreshing : t.refresh}</Button></div>
      <AdSpace label={t.ad} />
      {!lead ? <p role="status" className="border-b border-border py-16 text-center text-base">{t.empty}</p> : <><NewsStory item={lead} lang={lang} lead /><section className="grid auto-rows-fr gap-5 py-8 md:grid-cols-2 xl:grid-cols-3" aria-label={t.top}>{data.items.slice(1).map(item => <NewsStory key={item.url} item={item} lang={lang} />)}</section></>}
      <AdSpace label={t.ad} />
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5 text-sm"><span className="font-semibold">{t.footer}</span><nav className="flex gap-4"><Link to="/">Chequetto AI</Link><Link to="/blog">Blog</Link><Link to="/faq">FAQ</Link></nav></footer>
    </div>
  </main>;
}
