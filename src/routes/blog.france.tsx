import { createFileRoute } from "@tanstack/react-router";
import { CountryBlogEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/blog/france";
export const Route = createFileRoute("/blog/france")({
  head: () => ({
    meta: [
      { title: "Blog Chequetto France | Chequetto AI" },
      { name: "description", content: "Articles originaux sur l'IA pratique, les petites entreprises, l'apprentissage et la productivité en France." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "article" },
      { property: "og:title", content: "Une IA utile aux petites entreprises : améliorer un processus à la fois" },
      { property: "og:description", content: "Articles originaux sur l'IA pratique, les petites entreprises, l'apprentissage et la productivité en France." },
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
        "@type": "BlogPosting",
        headline: "Une IA utile aux petites entreprises : améliorer un processus à la fois",
        description: "Articles originaux sur l'IA pratique, les petites entreprises, l'apprentissage et la productivité en France.",
        inLanguage: "fr-FR",
        image: "https://www.chequetto.online/images/editorial/edition-fr.svg",
        author: { "@type": "Organization", name: "Chequetto Editorial" },
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  return <CountryBlogEdition id="fr" />;
}
