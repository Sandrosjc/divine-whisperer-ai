import { createFileRoute } from "@tanstack/react-router";
import { CountryJournalEdition } from "@/components/CountryEditorialEdition";
import { readEditorialNews } from "@/lib/news.functions";

const canonical = "https://www.chequetto.online/news/usa";
export const Route = createFileRoute("/news/usa")({
  loader: () => readEditorialNews({ data: { lang: "en", category: "top" } }),
  head: () => ({
    meta: [
      { title: "Chequetto US News | Chequetto AI" },
      { name: "description", content: "English-language news selection with identified sources and editorial context." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Chequetto US News" },
      { property: "og:description", content: "English-language news selection with identified sources and editorial context." },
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
        description: "English-language news selection with identified sources and editorial context.",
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
  const data = Route.useLoaderData();
  return <CountryJournalEdition id="us" data={data} />;
}
