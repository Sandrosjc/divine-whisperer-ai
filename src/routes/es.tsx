import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

const canonical = "https://www.chequetto.online/es";
const description = "Descubre Chequetto IA España: un asistente inteligente en español para crear ideas, aprender, organizarte y resolver tareas cotidianas.";
export const Route = createFileRoute("/es")({
  head: () => ({
    meta: [
      { title: "Chequetto IA España | Tu asistente de inteligencia artificial" },
      { name: "description", content: description },
      { name: "keywords", content: "asistente de IA España, inteligencia artificial en español, IA online, productividad, Chequetto IA, España" },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Chequetto IA España | Tu asistente de inteligencia artificial" },
      { property: "og:description", content: description },
      { property: "og:locale", content: "es-ES" },
      { property: "og:site_name", content: "Chequetto AI" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:description", content: description },
      { name: "geo.region", content: "ES" },
      { name: "content-language", content: "es-ES" }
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
        name: "Chequetto IA España",
        description,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        inLanguage: "es-ES",
        availableLanguage: ["es-ES"],
        audience: { "@type": "Audience", geographicArea: { "@type": "Country", name: "España" } },
        keywords: "asistente de IA España, inteligencia artificial en español, IA online, productividad, Chequetto IA, España, #ChequettoIA, #IAEspaña, #InteligenciaArtificial, #España",
        url: canonical,
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" }
      })
    }]
  }),
  component: NationalChequetto,
});

function NationalChequetto() {
  return <FirstContact edition="es" />;
}
