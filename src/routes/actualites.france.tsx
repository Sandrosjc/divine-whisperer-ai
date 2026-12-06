import { createFileRoute } from "@tanstack/react-router";
import { CountryJournalEdition } from "@/components/CountryEditorialEdition";
import { readEditorialNews } from "@/lib/news.functions";

const canonical = "https://www.chequetto.online/actualites/france";
export const Route = createFileRoute("/actualites/france")({
  loader: () => readEditorialNews({ data: { lang: "fr", category: "top" } }),
  head: () => ({
    meta: [
      { title: "Actualités Chequetto France | Chequetto AI" },
      { name: "description", content: "Actualités en français avec sources identifiées et contexte éditorial." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Actualités Chequetto France" },
      { property: "og:description", content: "Actualités en français avec sources identifiées et contexte éditorial." },
      { property: "og:url", content: canonical },
      { property: "og:site_name", content: "Chequetto AI" },
      { property: "og:image", content: "https://www.chequetto.online/images/editorial/edition-fr.svg" },
      { name: "twitter:card", content: "summary_large_image" }
    ],
    links: [{ rel: "canonical", href: canonical }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Actualités Chequetto France",
        description: "Actualités en français avec sources identifiées et contexte éditorial.",
        inLanguage: "fr-FR",
        image: "https://www.chequetto.online/images/editorial/edition-fr.svg",
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  const data = Route.useLoaderData();
  return <CountryJournalEdition id="fr" data={data} />;
}
