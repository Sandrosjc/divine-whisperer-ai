import { createFileRoute } from "@tanstack/react-router";
import { CountryJournalEdition } from "@/components/CountryEditorialEdition";
import { readEditorialNews } from "@/lib/news.functions";

const canonical = "https://www.chequetto.online/notizie/italia";
export const Route = createFileRoute("/notizie/italia")({
  loader: () => readEditorialNews({ data: { lang: "it", category: "top" } }),
  head: () => ({
    meta: [
      { title: "Notizie Chequetto Italia | Chequetto AI" },
      { name: "description", content: "Notizie in italiano con fonti indicate e contesto editoriale." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Notizie Chequetto Italia" },
      { property: "og:description", content: "Notizie in italiano con fonti indicate e contesto editoriale." },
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
        "@type": "CollectionPage",
        name: "Notizie Chequetto Italia",
        description: "Notizie in italiano con fonti indicate e contesto editoriale.",
        inLanguage: "it-IT",
        image: "https://www.chequetto.online/images/editorial/edition-it.svg",
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  const data = Route.useLoaderData();
  return <CountryJournalEdition id="it" data={data} />;
}
