import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

const canonical = "https://www.chequetto.online/fr";
const description = "Découvrez Chequetto IA France : un assistant intelligent en français pour créer, apprendre, planifier et simplifier le quotidien.";
export const Route = createFileRoute("/fr")({
  head: () => ({
    meta: [
      { title: "Chequetto IA France | Votre assistant intelligent" },
      { name: "description", content: description },
      { name: "keywords", content: "assistant IA France, intelligence artificielle en français, assistant IA en ligne, productivité, Chequetto IA, France" },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Chequetto IA France | Votre assistant intelligent" },
      { property: "og:description", content: description },
      { property: "og:locale", content: "fr-FR" },
      { property: "og:site_name", content: "Chequetto AI" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:description", content: description },
      { name: "geo.region", content: "FR" },
      { name: "content-language", content: "fr-FR" }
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
        name: "Chequetto IA France",
        description,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        inLanguage: "fr-FR",
        availableLanguage: ["fr-FR"],
        audience: { "@type": "Audience", geographicArea: { "@type": "Country", name: "France" } },
        keywords: "assistant IA France, intelligence artificielle en français, assistant IA en ligne, productivité, Chequetto IA, France, #ChequettoIA, #IAFrance, #IntelligenceArtificielle, #France",
        url: canonical,
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" }
      })
    }]
  }),
  component: NationalChequetto,
});

function NationalChequetto() {
  return <FirstContact edition="fr" />;
}
