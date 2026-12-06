import { createFileRoute } from "@tanstack/react-router";
import { CountryJournalEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/news/usa";
export const Route = createFileRoute("/news/usa")({
  head: () => ({
    meta: [
      { title: "Chequetto US News | Chequetto AI" },
      { name: "description", content: "This is the structure of Chequetto US News. News content will be added in a later stage." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Chequetto US News" },
      { property: "og:description", content: "This is the structure of Chequetto US News. News content will be added in a later stage." },
      { property: "og:url", content: canonical },
      { property: "og:site_name", content: "Chequetto AI" },
      { property: "og:image", content: "https://www.chequetto.online/images/editorial/edition-us.svg" },
      { name: "twitter:card", content: "summary_large_image" }
    ],
    links: [{ rel: "canonical", href: canonical }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Chequetto US News",
        description: "This is the structure of Chequetto US News. News content will be added in a later stage.",
        inLanguage: "en-US",
        image: "https://www.chequetto.online/images/editorial/edition-us.svg",
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  return <CountryJournalEdition id="us" />;
}
