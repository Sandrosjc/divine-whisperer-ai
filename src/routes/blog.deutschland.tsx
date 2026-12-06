import { createFileRoute } from "@tanstack/react-router";
import { CountryBlogEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/blog/deutschland";
export const Route = createFileRoute("/blog/deutschland")({
  head: () => ({
    meta: [
      { title: "Chequetto Blog Deutschland | Chequetto AI" },
      { name: "description", content: "Dies ist die Struktur des Chequetto Blogs Deutschland. Redaktionelle Inhalte werden in einer späteren Phase veröffentlicht." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Blog Chequetto Deutschland" },
      { property: "og:description", content: "Dies ist die Struktur des Chequetto Blogs Deutschland. Redaktionelle Inhalte werden in einer späteren Phase veröffentlicht." },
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
        name: "Blog Chequetto Deutschland",
        description: "Dies ist die Struktur des Chequetto Blogs Deutschland. Redaktionelle Inhalte werden in einer späteren Phase veröffentlicht.",
        inLanguage: "de-DE",
        image: "https://www.chequetto.online/images/editorial/edition-de.svg",
        author: { "@type": "Organization", name: "Chequetto Editorial" },
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  return <CountryBlogEdition id="de" />;
}
