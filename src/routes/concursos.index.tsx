import { createFileRoute, Link } from "@tanstack/react-router";
import { StandardInfoPage } from "@/components/StandardInfoPage";
import { AVISO_EDITORIAL, BANCAS, perfilBanca } from "@/lib/clara/editais/bancas";

const title = "Concursos públicos: conheça 10 bancas examinadoras | Chequetto";
const description = "Conheça o perfil editorial de 10 bancas de concursos públicos, entenda formatos de prova e encontre orientações para analisar editais com a Professora Clara.";
const baseUrl = "https://www.chequetto.online";
const bancaResumo: Record<string, string> = {
  cebraspe: "Itens de Certo ou Errado em muitas seleções; algumas provas adotam múltipla escolha.",
  fgv: "Múltipla escolha, frequentemente com enunciados longos, contextualizados e casos concretos.",
  fcc: "Múltipla escolha, com atenção recorrente à letra da lei e aos detalhes do enunciado.",
  vunesp: "Múltipla escolha, geralmente com enunciados diretos e cobrança de interpretação.",
  cesgranrio: "Múltipla escolha, combinando conhecimentos específicos, interpretação e raciocínio.",
  aocp: "Múltipla escolha, com presença de legislação e interpretação de textos.",
  ibfc: "Consulte o edital e as provas anteriores do cargo para identificar o formato específico da seleção.",
  quadrix: "O formato pode variar conforme o órgão e o cargo; confira o edital e provas anteriores.",
  consulplan: "O formato depende da seleção; use o edital e provas anteriores como referência.",
  idecan: "Confira o edital da seleção e provas anteriores do mesmo cargo para reconhecer o formato.",
};

export const Route = createFileRoute("/concursos/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${baseUrl}/concursos` }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: `${baseUrl}/concursos`,
        inLanguage: "pt-BR",
        hasPart: BANCAS.map((id) => {
          const perfil = perfilBanca(id);
          return { "@type": "WebPage", name: perfil.nome, url: `${baseUrl}/concursos/bancas/${id}` };
        }),
      }),
    }],
  }),
  component: Page,
});

function Page() {
  return (
    <StandardInfoPage title="Concursos públicos: conheça 10 bancas examinadoras">
      <p>As bancas organizadoras têm estilos e formatos próprios. Conhecer essas características ajuda a direcionar a preparação, sempre conferindo o edital e as provas do cargo desejado.</p>
      <section aria-labelledby="lista-bancas">
        <h2 id="lista-bancas" className="text-xl font-semibold text-foreground">As 10 bancas</h2>
        <ul className="mt-3 space-y-4">
          {BANCAS.map((id) => {
            const perfil = perfilBanca(id);
            return (
              <li key={id} className="rounded-xl border border-border p-4">
                <h3 className="font-semibold text-foreground"><Link className="underline underline-offset-4" to="/concursos/bancas/$banca" params={{ banca: id }}>{perfil.nome}</Link></h3>
                <p>{bancaResumo[id] ?? perfil.formato}</p>
              </li>
            );
          })}
        </ul>
      </section>
      <aside className="rounded-xl border border-border bg-muted/30 p-4" aria-label="Aviso editorial">
        <h2 className="font-semibold text-foreground">Aviso editorial</h2>
        <p>{AVISO_EDITORIAL}</p>
      </aside>
      <p>Quer analisar um edital ou treinar questões com a Professora Clara? <Link className="font-semibold text-foreground underline underline-offset-4" to="/">Acesse a Chequetto e converse com a Clara.</Link></p>
    </StandardInfoPage>
  );
}
