import { createFileRoute } from "@tanstack/react-router";
import { CountryBlogEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/blog/italia";
export const Route = createFileRoute("/blog/italia")({
  head: () => ({
    meta: [
      { title: "Blog Chequetto Italia | Chequetto AI" },
      { name: "description", content: "Questa è la struttura del Blog Chequetto Italia. I contenuti editoriali saranno pubblicati in una fase successiva." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Blog Chequetto Italia" },
      { property: "og:description", content: "Questa è la struttura del Blog Chequetto Italia. I contenuti editoriali saranno pubblicati in una fase successiva." },
      { property: "og:url", content: canonical },
      { property: "og:site_name", content: "Chequetto AI" },
      { property: "og:image", content: "https://www.chequetto.online/images/editorial/edition-it.svg" },
      { name: "twitter:card", content: "summary_large_image" }
    ],
    links: [{ rel: "canonical", href: canonical }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Blog Chequetto Italia",
        description: "Questa è la struttura del Blog Chequetto Italia. I contenuti editoriali saranno pubblicati in una fase successiva.",
        inLanguage: "it-IT",
        image: "https://www.chequetto.online/images/editorial/edition-it.svg",
        author: { "@type": "Organization", name: "Chequetto Editorial" },
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  return <CountryBlogEdition id="it" />;
}
