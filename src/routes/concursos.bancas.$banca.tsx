import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { StandardInfoPage } from "@/components/StandardInfoPage";
import { AVISO_EDITORIAL, BANCAS, perfilBanca, type BancaId } from "@/lib/clara/editais/bancas";

const baseUrl = "https://www.chequetto.online";
const grauLabel = { alto: "Alto", medio: "Médio", baixo: "Baixo" } as const;

export const Route = createFileRoute("/concursos/bancas/$banca")({
  loader: ({ params }) => {
    if (!BANCAS.includes(params.banca as BancaId)) throw notFound();
    const banca = params.banca as BancaId;
    return { banca, perfil: perfilBanca(banca) };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Banca de concurso | Chequetto" }] };
    const { perfil } = loaderData;
    const title = `${perfil.nome}: perfil e estratégias para concursos | Chequetto`;
    const description = `Veja o formato de prova, os focos de cobrança, pegadinhas e estratégias de estudo para concursos organizados por ${perfil.nome}.`;
    const url = `${baseUrl}/concursos/bancas/${perfil.id}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [{
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: title,
          description,
          mainEntityOfPage: url,
          inLanguage: "pt-BR",
          author: { "@type": "Organization", name: "Chequetto" },
          publisher: { "@type": "Organization", name: "Chequetto" },
        }),
      }],
    };
  },
  component: Page,
});

function Page() {
  const { perfil } = Route.useLoaderData();
  const formato = perfil.formato || "O formato pode variar conforme o órgão e o cargo. Consulte o edital e resolva provas anteriores da mesma seleção.";
  const pegadinhas = perfil.pegadinhas.length ? perfil.pegadinhas : [
    "Confira com atenção as exceções e condições previstas no edital e na legislação indicada.",
    "Leia o comando da questão e compare cada alternativa com a fonte de estudo.",
  ];
  const estrategias = perfil.estrategia.length ? perfil.estrategia : [
    "Leia o edital completo e monte um plano com as disciplinas e conteúdos exigidos.",
    "Resolva provas anteriores da banca para o mesmo cargo, quando disponíveis.",
  ];
  return (
    <StandardInfoPage title={`Como estudar para provas da ${perfil.nome}`}>
      <p><strong className="text-foreground">Formato da prova:</strong> {formato}</p>
      <section>
        <h2 className="text-lg font-semibold text-foreground">Foco de cobrança — orientação editorial</h2>
        <ul className="list-disc pl-5">
          <li>Lei seca: {grauLabel[perfil.foco.leiSeca]}</li>
          <li>Doutrina: {grauLabel[perfil.foco.doutrina]}</li>
          <li>Jurisprudência: {grauLabel[perfil.foco.jurisprudencia]}</li>
        </ul>
      </section>
      <section>
        <h2 className="text-lg font-semibold text-foreground">Pegadinhas para observar</h2>
        <ul className="list-disc pl-5">{pegadinhas.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>
      <section>
        <h2 className="text-lg font-semibold text-foreground">Estratégias de preparação</h2>
        <ul className="list-disc pl-5">{estrategias.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>
      <aside className="rounded-xl border border-border bg-muted/30 p-4" aria-label="Aviso editorial">
        <h2 className="font-semibold text-foreground">Aviso editorial</h2>
        <p>{AVISO_EDITORIAL}</p>
      </aside>
      <nav className="flex flex-wrap gap-4">
        <Link className="font-semibold text-foreground underline underline-offset-4" to="/concursos">← Todas as bancas</Link>
        <Link className="font-semibold text-foreground underline underline-offset-4" to="/">Ir para a Professora Clara</Link>
      </nav>
    </StandardInfoPage>
  );
}
