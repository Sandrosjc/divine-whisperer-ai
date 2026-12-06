import { createFileRoute } from "@tanstack/react-router";
import { CountryJournalEdition } from "@/components/CountryEditorialEdition";
import { readEditorialNews } from "@/lib/news.functions";

const canonical = "https://www.chequetto.online/nachrichten/deutschland";
export const Route = createFileRoute("/nachrichten/deutschland")({
  loader: () => readEditorialNews({ data: { lang: "de", category: "top" } }),
  head: () => ({
    meta: [
      { title: "Chequetto Nachrichten Deutschland | Chequetto AI" },
      { name: "description", content: "Nachrichten auf Deutsch mit ausgewiesenen Quellen und redaktionellem Kontext." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Chequetto Nachrichten Deutschland" },
      { property: "og:description", content: "Nachrichten auf Deutsch mit ausgewiesenen Quellen und redaktionellem Kontext." },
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
        "@type": "CollectionPage",
        name: "Chequetto Nachrichten Deutschland",
        description: "Nachrichten auf Deutsch mit ausgewiesenen Quellen und redaktionellem Kontext.",
        inLanguage: "de-DE",
        image: "https://www.chequetto.online/images/editorial/edition-de.svg",
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  const data = Route.useLoaderData();
  return <CountryJournalEdition id="de" data={data} />;
}
