import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

const canonical = "https://www.chequetto.online/en";
const description = "Meet Chequetto AI USA: an intelligent assistant in English for ideas, learning, planning and everyday tasks.";
export const Route = createFileRoute("/en")({
  head: () => ({
    meta: [
      { title: "Chequetto AI USA | Your AI assistant in English" },
      { name: "description", content: description },
      { name: "keywords", content: "AI assistant USA, artificial intelligence, online AI assistant, productivity AI, Chequetto AI, United States" },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Chequetto AI USA | Your AI assistant in English" },
      { property: "og:description", content: description },
      { property: "og:locale", content: "en-US" },
      { property: "og:site_name", content: "Chequetto AI" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:description", content: description },
      { name: "geo.region", content: "US" },
      { name: "content-language", content: "en-US" }
    ],
    links: [
      { rel: "canonical", href: canonical },
      { rel: "alternate", hrefLang: "pt-BR", href: "https://www.chequetto.online/pt" },
      { rel: "alternate", hrefLang: "en-US", href: "https://www.chequetto.online/en" },
      { rel: "alternate", hrefLang: "es-ES", href: "https://www.chequetto.online/es" },
      { rel: "alternate", hrefLang: "fr-FR", href: "https://www.chequetto.online/fr" },
      { rel: "alternate", hrefLang: "de-DE", href: "https://www.chequetto.online/de" },
      { rel: "alternate", hrefLang: "it-IT", href: "https://www.chequetto.online/it" }
    ],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "Chequetto AI USA",
        description,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        inLanguage: "en-US",
        availableLanguage: ["en-US"],
        audience: { "@type": "Audience", geographicArea: { "@type": "Country", name: "United States" } },
        keywords: "AI assistant USA, artificial intelligence, online AI assistant, productivity AI, Chequetto AI, United States, #ChequettoAI, #USAI, #ArtificialIntelligence, #USA",
        url: canonical,
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" }
      })
    }]
  }),
  component: NationalChequetto,
});

function NationalChequetto() {
  return <FirstContact edition="en" />;
}
