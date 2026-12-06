import { createFileRoute } from "@tanstack/react-router";
import { CountryBlogEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/blog/deutschland";
export const Route = createFileRoute("/blog/deutschland")({
  head: () => ({
    meta: [
      { title: "Chequetto Blog Deutschland | Chequetto AI" },
      { name: "description", content: "Eigenständige Beiträge über praktische KI, Mittelstand, Lernen und verantwortungsvolle Produktivität in Deutschland." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "article" },
      { property: "og:title", content: "Praktische KI im Mittelstand: zuerst einen klaren Arbeitsablauf verbessern" },
      { property: "og:description", content: "Eigenständige Beiträge über praktische KI, Mittelstand, Lernen und verantwortungsvolle Produktivität in Deutschland." },
      { property: "og:url", content: canonical },
      { property: "og:site_name", content: "Chequetto AI" },
      { property: "og:image", content: "https://www.chequetto.online/images/editorial/edition-de.svg" },
      { name: "twitter:card", content: "summary_large_image" }
    ],
    links: [{ rel: "canonical", href: canonical }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: "Praktische KI im Mittelstand: zuerst einen klaren Arbeitsablauf verbessern",
        description: "Eigenständige Beiträge über praktische KI, Mittelstand, Lernen und verantwortungsvolle Produktivität in Deutschland.",
        inLanguage: "de-DE",
        image: "https://www.chequetto.online/images/editorial/edition-de.svg",
        author: { "@type": "Organization", name: "Chequetto Editorial" },
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  return <CountryBlogEdition id="de" />;
}
