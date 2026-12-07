import { createFileRoute } from "@tanstack/react-router";
import { readJournalArticles } from "@/lib/journal.functions";

const canonical = "https://www.chequetto.online/jornal/brasil";
export const Route = createFileRoute("/jornal/brasil/")({
  loader: () => readJournalArticles(),
  head: () => ({
    meta: [
      { title: "Jornal Chequetto Brasil | Notícias, análise e inovação" },
      { name: "description", content: "Reportagens e análises originais sobre Brasil, economia, tecnologia, inovação, trabalho e desenvolvimento." },
      { name: "robots", content: "index,follow,max-image-preview:large" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Jornal Chequetto Brasil" },
      { property: "og:description", content: "Reportagens e análises sobre os assuntos que transformam o Brasil." },
      { property: "og:url", content: canonical },
      { property: "og:site_name", content: "Chequetto AI" },
      { property: "og:image", content: "https://www.chequetto.online/images/editorial/jornal-brasil-qualificacao-2030.svg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: canonical }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Jornal Chequetto Brasil",
        description: "Reportagens e análises sobre os assuntos que transformam o Brasil.",
        inLanguage: "pt-BR",
        image: "https://www.chequetto.online/images/editorial/jornal-brasil-qualificacao-2030.svg",
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online/" },
        mainEntityOfPage: canonical,
      }),
    }],
  }),
  component: JournalHome,
});

function JournalHome() {
  const articles = Route.useLoaderData();
  const featured = articles[0];
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
        <header className="border-b-2 border-foreground pb-8">
          <a href="/" className="text-sm font-semibold text-gold hover:underline">Chequetto AI</a>
          <p className="mt-8 text-xs font-bold uppercase tracking-[0.22em] text-gold">Brasil · Jornal diário</p>
          <h1 className="mt-3 font-display text-5xl font-bold sm:text-7xl">Jornal Chequetto</h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">Jornalismo, contexto e análise para compreender as transformações do Brasil.</p>
        </header>
        {featured ? (
          <section className="grid gap-8 py-10 md:grid-cols-[1.2fr_1fr]">
            <a href={`/jornal/brasil/${featured.slug}`} className="group block overflow-hidden rounded-2xl border border-border bg-card">
              <img src={featured.image_url || "/images/editorial/jornal-brasil-qualificacao-2030.svg"} alt={featured.title} className="aspect-[1200/630] w-full object-cover transition duration-300 group-hover:scale-[1.01]" />
              <div className="p-6 sm:p-8">
                <p className="text-xs font-bold uppercase tracking-wider text-gold">Matéria de capa · {new Date(featured.edition_date + "T12:00:00-03:00").toLocaleDateString("pt-BR")}</p>
                <h2 className="mt-3 font-display text-3xl font-bold leading-tight sm:text-4xl">{featured.title}</h2>
                <p className="mt-4 leading-7 text-muted-foreground">{featured.subtitle}</p>
                <span className="mt-6 inline-block font-bold text-gold">Ler reportagem completa →</span>
              </div>
            </a>
            <aside className="flex flex-col justify-center rounded-2xl border border-gold/30 bg-card p-7">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Informação que vira conhecimento</p>
              <h2 className="mt-4 font-display text-3xl font-bold">Entenda o que está mudando. Prepare-se para o que vem pela frente.</h2>
              <p className="mt-4 leading-7 text-muted-foreground">Converse com a Chequetto AI sobre a reportagem, aprofunde o assunto e descubra caminhos de aprendizado, inclusive cursos gratuitos.</p>
              <a href={`/pt?news_topic=${encodeURIComponent("Quero conhecer os principais assuntos do Jornal Chequetto Brasil e encontrar cursos gratuitos para aprender mais.")}&news_lang=pt`} className="mt-7 inline-flex w-fit rounded-xl bg-gold px-5 py-3 font-bold text-black hover:brightness-110">Explorar com a Chequetto</a>
            </aside>
          </section>
        ) : (
          <section className="py-16 text-center">
            <h2 className="font-display text-3xl font-bold">A próxima edição está sendo preparada</h2>
            <p className="mt-3 text-muted-foreground">O arquivo será atualizado assim que uma reportagem verificada for publicada.</p>
          </section>
        )}
        <section className="mt-6 border-t border-border pt-8">
          <h2 className="font-display text-3xl font-bold">Arquivo de edições</h2>
          {articles.length > 1 ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {articles.slice(1).map(article => (
                <a key={article.id} href={`/jornal/brasil/${article.slug}`} className="rounded-xl border border-border bg-card p-5 transition hover:border-gold/60">
                  <p className="text-xs font-semibold text-gold">{new Date(article.edition_date + "T12:00:00-03:00").toLocaleDateString("pt-BR")} · {article.source_name}</p>
                  <h3 className="mt-2 text-xl font-bold">{article.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{article.subtitle}</p>
                  <span className="mt-4 inline-block text-sm font-semibold text-gold">Abrir edição →</span>
                </a>
              ))}
            </div>
          ) : <p className="mt-4 text-muted-foreground">Esta é a primeira edição arquivada do Jornal Chequetto Brasil.</p>}
        </section>
        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-sm text-muted-foreground">
          <span>© Chequetto · Jornal Brasil</span>
          <a href="/pt" className="font-semibold text-gold hover:underline">Conheça a IA Chequetto</a>
        </footer>
      </div>
    </main>
  );
}
