import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

const canonical = "https://www.chequetto.online/de";
const description = "Entdecken Sie Chequetto KI Deutschland: einen deutschsprachigen KI-Assistenten für Ideen, Lernen, Planung und den Alltag.";
export const Route = createFileRoute("/de")({
  head: () => ({
    meta: [
      { title: "Chequetto KI Deutschland | Ihr intelligenter Assistent" },
      { name: "description", content: description },
      { name: "keywords", content: "KI Assistent Deutschland, künstliche Intelligenz, KI online, Produktivität, Chequetto KI, Deutschland" },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Chequetto KI Deutschland | Ihr intelligenter Assistent" },
      { property: "og:description", content: description },
      { property: "og:locale", content: "de-DE" },
      { property: "og:site_name", content: "Chequetto AI" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:description", content: description },
      { name: "geo.region", content: "DE" },
      { name: "content-language", content: "de-DE" }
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
        name: "Chequetto KI Deutschland",
        description,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        inLanguage: "de-DE",
        availableLanguage: ["de-DE"],
        audience: { "@type": "Audience", geographicArea: { "@type": "Country", name: "Deutschland" } },
        keywords: "KI Assistent Deutschland, künstliche Intelligenz, KI online, Produktivität, Chequetto KI, Deutschland, #ChequettoKI, #KIDeutschland, #KünstlicheIntelligenz, #Deutschland",
        url: canonical,
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" }
      })
    }]
  }),
  component: NationalChequetto,
});

function NationalChequetto() {
  return <FirstContact edition="de" />;
}
