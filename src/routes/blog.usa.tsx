import { createFileRoute } from "@tanstack/react-router";
import { CountryBlogEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/blog/usa";
export const Route = createFileRoute("/blog/usa")({
  head: () => ({
    meta: [
      { title: "Chequetto US Blog | Chequetto AI" },
      { name: "description", content: "This is the structure of the Chequetto US Blog. Editorial content will be published in a later stage." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Blog Chequetto United States" },
      { property: "og:description", content: "This is the structure of the Chequetto US Blog. Editorial content will be published in a later stage." },
      { property: "og:url", content: canonical },
      { property: "og:site_name", content: "Chequetto AI" },
      { property: "og:image", content: "https://www.chequetto.online/images/editorial/edition-us.svg" },
      { name: "twitter:card", content: "summary_large_image" }
    ],
    links: [{ rel: "canonical", href: canonical }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Blog Chequetto United States",
        description: "This is the structure of the Chequetto US Blog. Editorial content will be published in a later stage.",
        inLanguage: "en-US",
        image: "https://www.chequetto.online/images/editorial/edition-us.svg",
        author: { "@type": "Organization", name: "Chequetto Editorial" },
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  return <CountryBlogEdition id="us" />;
}
