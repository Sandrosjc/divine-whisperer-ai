import { createFileRoute } from "@tanstack/react-router";
import { CountryJournalEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/jornal/brasil";
export const Route = createFileRoute("/jornal/brasil")({
  head: () => ({
    meta: [
      { title: "Jornal Chequetto Brasil | Chequetto AI" },
      { name: "description", content: "Esta é a estrutura do Jornal Chequetto Brasil. As notícias serão adicionadas em uma etapa posterior." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Jornal Chequetto Brasil" },
      { property: "og:description", content: "Esta é a estrutura do Jornal Chequetto Brasil. As notícias serão adicionadas em uma etapa posterior." },
      { property: "og:url", content: canonical },
      { property: "og:site_name", content: "Chequetto AI" },
      { property: "og:image", content: "https://www.chequetto.online/images/editorial/edition-br.svg" },
      { name: "twitter:card", content: "summary_large_image" }
    ],
    links: [{ rel: "canonical", href: canonical }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Jornal Chequetto Brasil",
        description: "Esta é a estrutura do Jornal Chequetto Brasil. As notícias serão adicionadas em uma etapa posterior.",
        inLanguage: "pt-BR",
        image: "https://www.chequetto.online/images/editorial/edition-br.svg",
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  return <CountryJournalEdition id="br" />;
}
