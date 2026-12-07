import { createFileRoute, notFound } from "@tanstack/react-router";
import { readJournalArticle } from "@/lib/journal.functions";

const base = "https://www.chequetto.online";

export const Route = createFileRoute("/jornal/brasil/$slug")({
  loader: async ({ params }) => {
    const article = await readJournalArticle({ data: { slug: params.slug } });
    if (!article) throw notFound();
    return article;
  },
  head: ({ loaderData }) => {
    const article = loaderData;
    if (!article) return { meta: [{ title: "Matéria não encontrada | Jornal Chequetto" }] };
    const canonical = `${base}/jornal/brasil/${article.slug}`;
    const description = article.subtitle || article.content.split("\n\n")[0]?.slice(0, 155) || article.title;
    return {
      meta: [
        { title: `${article.title} | Jornal Chequetto Brasil` },
        { name: "description", content: description },
        { name: "robots", content: "index,follow,max-image-preview:large" },
        { property: "og:type", content: "article" },
        { property: "og:title", content: article.title },
        { property: "og:description", content: description },
        { property: "og:url", content: canonical },
        { property: "og:image", content: article.image_url || `${base}/images/editorial/jornal-brasil-qualificacao-2030.svg` },
        { property: "og:site_name", content: "Jornal Chequetto Brasil" },
        { property: "og:locale", content: "pt_BR" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: article.title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: article.image_url || `${base}/images/editorial/jornal-brasil-qualificacao-2030.svg` },
      ],
      links: [{ rel: "canonical", href: canonical }],
      scripts: [{
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: article.title,
          description,
          image: [article.image_url || `${base}/images/editorial/jornal-brasil-qualificacao-2030.svg`],
          datePublished: article.created_at,
          dateModified: article.created_at,
          author: { "@type": "Organization", name: "Redação Jornal Chequetto" },
          publisher: { "@type": "Organization", name: "Chequetto AI", url: base },
          mainEntityOfPage: canonical,
          inLanguage: "pt-BR",
          isAccessibleForFree: true,
        }),
      }],
    };
  },
  component: ArticlePage,
});

function ArticlePage() {
  const article = Route.useLoaderData();
  const paragraphs = article.content.split("\n\n").filter(Boolean);
  const prompt = `Quero entender melhor esta reportagem do Jornal Chequetto: ${article.title}. Explique os fatos, os impactos para o Brasil e o que posso aprender ou fazer sobre esse tema. Também quero conhecer cursos gratuitos relacionados ao assunto.`;
  const aiUrl = `/pt?news_topic=${encodeURIComponent(prompt)}&news_lang=pt`;
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6">
        <a href="/jornal/brasil" className="text-sm font-semibold text-gold hover:underline">← Jornal Chequetto Brasil</a>
        <header className="border-b border-border pb-7 pt-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Jornal Chequetto · Brasil · {new Date(article.edition_date + "T12:00:00-03:00").toLocaleDateString("pt-BR")}</p>
          <h1 className="mt-4 font-display text-4xl font-bold leading-tight sm:text-5xl">{article.title}</h1>
          <p className="mt-5 text-xl leading-8 text-muted-foreground">{article.subtitle}</p>
        </header>
        {article.image_url && <img src={article.image_url} alt={article.title} className="mt-8 aspect-[1200/630] w-full rounded-2xl object-cover" />}
        <article className="prose prose-lg mt-8 max-w-none dark:prose-invert">
          {paragraphs.map((paragraph, index) => <p key={index} className="text-base leading-8 sm:text-lg">{paragraph}</p>)}
        </article>
        <section className="mt-10 rounded-2xl border border-gold/40 bg-card p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold">✦ O que está em jogo para você</h2>
          <p className="mt-4 whitespace-pre-line leading-8 text-muted-foreground">{article.analysis}</p>
          <a href={aiUrl} className="mt-6 inline-flex rounded-xl bg-gold px-6 py-3 font-bold text-black transition hover:brightness-110">Converse com a Chequetto sobre esta matéria</a>
          <p className="mt-3 text-sm text-muted-foreground">Explore também os cursos gratuitos e descubra como transformar informação em conhecimento e oportunidades.</p>
        </section>
        <footer className="mt-8 border-t border-border pt-5 text-sm text-muted-foreground">
          <p>Fonte: {article.source_name}</p>
          <p className="mt-2">Visualizações: {article.views_count.toLocaleString("pt-BR")}</p>
          <p className="mt-2">© Jornal Chequetto Brasil · Conteúdo editorial independente.</p>
        </footer>
      </div>
    </main>
  );
}
