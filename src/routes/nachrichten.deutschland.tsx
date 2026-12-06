import { createFileRoute } from "@tanstack/react-router";
import { CountryJournalEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/nachrichten/deutschland";
export const Route = createFileRoute("/nachrichten/deutschland")({
  head: () => ({
    meta: [
      { title: "Chequetto Nachrichten Deutschland | Chequetto AI" },
      { name: "description", content: "Dies ist die Struktur der Chequetto Nachrichten Deutschland. Nachrichten werden in einer späteren Phase ergänzt." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Chequetto Nachrichten Deutschland" },
      { property: "og:description", content: "Dies ist die Struktur der Chequetto Nachrichten Deutschland. Nachrichten werden in einer späteren Phase ergänzt." },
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
        description: "Dies ist die Struktur der Chequetto Nachrichten Deutschland. Nachrichten werden in einer späteren Phase ergänzt.",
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
  return <CountryJournalEdition id="de" />;
}
