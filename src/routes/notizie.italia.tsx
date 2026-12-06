import { createFileRoute } from "@tanstack/react-router";
import { CountryJournalEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/notizie/italia";
export const Route = createFileRoute("/notizie/italia")({
  head: () => ({
    meta: [
      { title: "Notizie Chequetto Italia | Chequetto AI" },
      { name: "description", content: "Questa è la struttura delle Notizie Chequetto Italia. Le notizie saranno aggiunte in una fase successiva." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Notizie Chequetto Italia" },
      { property: "og:description", content: "Questa è la struttura delle Notizie Chequetto Italia. Le notizie saranno aggiunte in una fase successiva." },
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
        description: "Questa è la struttura delle Notizie Chequetto Italia. Le notizie saranno aggiunte in una fase successiva.",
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
  return <CountryJournalEdition id="it" />;
}
