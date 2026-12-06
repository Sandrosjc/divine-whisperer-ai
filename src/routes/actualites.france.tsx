import { createFileRoute } from "@tanstack/react-router";
import { CountryJournalEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/actualites/france";
export const Route = createFileRoute("/actualites/france")({
  head: () => ({
    meta: [
      { title: "Actualités Chequetto France | Chequetto AI" },
      { name: "description", content: "Voici la structure du Journal Chequetto France. Les actualités seront ajoutées lors d'une prochaine étape." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Actualités Chequetto France" },
      { property: "og:description", content: "Voici la structure du Journal Chequetto France. Les actualités seront ajoutées lors d'une prochaine étape." },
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
        description: "Voici la structure du Journal Chequetto France. Les actualités seront ajoutées lors d'une prochaine étape.",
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
  return <CountryJournalEdition id="fr" />;
}
