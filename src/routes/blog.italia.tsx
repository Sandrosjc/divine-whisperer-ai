import { createFileRoute } from "@tanstack/react-router";
import { CountryBlogEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/blog/italia";
export const Route = createFileRoute("/blog/italia")({
  head: () => ({
    meta: [
      { title: "Blog Chequetto Italia | Chequetto AI" },
      { name: "description", content: "Articoli originali su IA pratica, imprese familiari, artigianato, apprendimento e produttività in Italia." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "article" },
      { property: "og:title", content: "IA per le piccole imprese: partire da un'attività concreta" },
      { property: "og:description", content: "Articoli originali su IA pratica, imprese familiari, artigianato, apprendimento e produttività in Italia." },
      { property: "og:url", content: canonical },
      { property: "og:site_name", content: "Chequetto AI" },
      { property: "og:image", content: "https://www.chequetto.online/images/editorial/edition-it.svg" },
      { name: "twitter:card", content: "summary_large_image" }
    ],
    links: [{ rel: "canonical", href: canonical }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: "IA per le piccole imprese: partire da un'attività concreta",
        description: "Articoli originali su IA pratica, imprese familiari, artigianato, apprendimento e produttività in Italia.",
        inLanguage: "it-IT",
        image: "https://www.chequetto.online/images/editorial/edition-it.svg",
        author: { "@type": "Organization", name: "Chequetto Editorial" },
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  return <CountryBlogEdition id="it" />;
}
