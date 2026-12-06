import { createFileRoute } from "@tanstack/react-router";
import { CountryJournalEdition } from "@/components/CountryEditorialEdition";
import { readEditorialNews } from "@/lib/news.functions";

const canonical = "https://www.chequetto.online/noticias/espana";
export const Route = createFileRoute("/noticias/espana")({
  loader: () => readEditorialNews({ data: { lang: "es", category: "top" } }),
  head: () => ({
    meta: [
      { title: "Noticias Chequetto España | Chequetto AI" },
      { name: "description", content: "Noticias en español con fuentes identificadas y contexto editorial." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Noticias Chequetto España" },
      { property: "og:description", content: "Noticias en español con fuentes identificadas y contexto editorial." },
      { property: "og:url", content: canonical },
      { property: "og:site_name", content: "Chequetto AI" },
      { property: "og:image", content: "https://www.chequetto.online/images/editorial/edition-es.svg" },
      { name: "twitter:card", content: "summary_large_image" }
    ],
    links: [{ rel: "canonical", href: canonical }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Noticias Chequetto España",
        description: "Noticias en español con fuentes identificadas y contexto editorial.",
        inLanguage: "es-ES",
        image: "https://www.chequetto.online/images/editorial/edition-es.svg",
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  const data = Route.useLoaderData();
  return <CountryJournalEdition id="es" data={data} />;
}
