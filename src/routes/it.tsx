import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

const canonical = "https://www.chequetto.online/it";
const description = "Scopri Chequetto IA Italia: un assistente intelligente in italiano per creare idee, imparare, organizzare e semplificare la vita quotidiana.";
export const Route = createFileRoute("/it")({
  head: () => ({
    meta: [
      { title: "Chequetto IA Italia | Il tuo assistente intelligente" },
      { name: "description", content: description },
      { name: "keywords", content: "assistente IA Italia, intelligenza artificiale in italiano, assistente IA online, produttività, Chequetto IA, Italia" },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Chequetto IA Italia | Il tuo assistente intelligente" },
      { property: "og:description", content: description },
      { property: "og:locale", content: "it-IT" },
      { property: "og:site_name", content: "Chequetto AI" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:description", content: description },
      { name: "geo.region", content: "IT" },
      { name: "content-language", content: "it-IT" }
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
        name: "Chequetto IA Italia",
        description,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        inLanguage: "it-IT",
        availableLanguage: ["it-IT"],
        audience: { "@type": "Audience", geographicArea: { "@type": "Country", name: "Italia" } },
        keywords: "assistente IA Italia, intelligenza artificiale in italiano, assistente IA online, produttività, Chequetto IA, Italia, #ChequettoIA, #IAItalia, #IntelligenzaArtificiale, #Italia",
        url: canonical,
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" }
      })
    }]
  }),
  component: NationalChequetto,
});

function NationalChequetto() {
  return <FirstContact edition="it" />;
}
