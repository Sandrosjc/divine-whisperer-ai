import { createFileRoute } from "@tanstack/react-router";
import { CountryBlogEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/blog/espana";
export const Route = createFileRoute("/blog/espana")({
  head: () => ({
    meta: [
      { title: "Blog Chequetto España | Chequetto AI" },
      { name: "description", content: "Artículos originales sobre inteligencia artificial práctica, comercio, turismo, aprendizaje y productividad en España." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "article" },
      { property: "og:title", content: "Inteligencia artificial para pequeños negocios: mejorar una tarea cada vez" },
      { property: "og:description", content: "Artículos originales sobre inteligencia artificial práctica, comercio, turismo, aprendizaje y productividad en España." },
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
        "@type": "BlogPosting",
        headline: "Inteligencia artificial para pequeños negocios: mejorar una tarea cada vez",
        description: "Artículos originales sobre inteligencia artificial práctica, comercio, turismo, aprendizaje y productividad en España.",
        inLanguage: "es-ES",
        image: "https://www.chequetto.online/images/editorial/edition-es.svg",
        author: { "@type": "Organization", name: "Chequetto Editorial" },
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  return <CountryBlogEdition id="es" />;
}
