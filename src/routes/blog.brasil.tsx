import { createFileRoute } from "@tanstack/react-router";
import { CountryBlogEdition } from "@/components/CountryEditorialEdition";

const canonical = "https://www.chequetto.online/blog/brasil";
export const Route = createFileRoute("/blog/brasil")({
  head: () => ({
    meta: [
      { title: "Blog Chequetto Brasil | Chequetto AI" },
      { name: "description", content: "Ideias práticas sobre inteligência artificial, pequenos negócios, educação e produtividade no Brasil." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "article" },
      { property: "og:title", content: "IA útil no pequeno negócio: comece pelo problema, não pela ferramenta" },
      { property: "og:description", content: "Ideias práticas sobre inteligência artificial, pequenos negócios, educação e produtividade no Brasil." },
      { property: "og:url", content: canonical },
      { property: "og:site_name", content: "Chequetto AI" },
      { property: "og:image", content: "https://www.chequetto.online/images/editorial/edition-br.svg" },
      { name: "twitter:card", content: "summary_large_image" }
    ],
    links: [{ rel: "canonical", href: canonical }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: "IA útil no pequeno negócio: comece pelo problema, não pela ferramenta",
        description: "Ideias práticas sobre inteligência artificial, pequenos negócios, educação e produtividade no Brasil.",
        inLanguage: "pt-BR",
        image: "https://www.chequetto.online/images/editorial/edition-br.svg",
        author: { "@type": "Organization", name: "Chequetto Editorial" },
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical
      })
    }]
  }),
  component: EditionPage
});
function EditionPage() {
  return <CountryBlogEdition id="br" />;
}
