import { createFileRoute } from "@tanstack/react-router";
import { CountryJournalEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/noticias/espana";
export const Route = createFileRoute("/noticias/espana")({
  head: () => ({
    meta: [
      { title: "Noticias Chequetto España | Chequetto AI" },
      { name: "description", content: "Esta es la estructura de Noticias Chequetto España. Las noticias se añadirán en una etapa posterior." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Noticias Chequetto España" },
      { property: "og:description", content: "Esta es la estructura de Noticias Chequetto España. Las noticias se añadirán en una etapa posterior." },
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
        description: "Esta es la estructura de Noticias Chequetto España. Las noticias se añadirán en una etapa posterior.",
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
  return <CountryJournalEdition id="es" />;
}
