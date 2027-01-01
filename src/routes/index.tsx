import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Chequetto AI | Professora Clara para ENEM e Concursos" },
      { name: "description", content: "Estude para o ENEM e concursos públicos com a Professora Clara: plano de estudos personalizado, questões, simulados, redação e acompanhamento da evolução." },
      { name: "keywords", content: "Chequetto, Professora Clara, IA para ENEM, tutora ENEM, preparação para concursos públicos, questões de concurso, redação ENEM, simulados, plano de estudos, edital, método Pareto 80/20, competências redação ENEM, microdados INEP" },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: "Chequetto AI | Professora Clara para ENEM e Concursos" },
      { property: "og:description", content: "Uma tutora inteligente, acolhedora e paciente para preparar você para o ENEM e concursos públicos." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
      { property: "og:url", content: "https://www.chequetto.online/" },
      { property: "og:site_name", content: "Chequetto" },
      { property: "og:locale", content: "pt_BR" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Chequetto AI | Professora Clara para ENEM e Concursos" },
      { name: "twitter:description", content: "Tutoria inteligente para ENEM e concursos públicos, com plano de estudos, questões, simulados e redação." },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "WebSite", "@id": "https://www.chequetto.online/#website", url: "https://www.chequetto.online/", name: "Chequetto", alternateName: ["IA Chequetto", "Chequetto Online"], inLanguage: ["pt-BR"], description: "Plataforma de tutoria com inteligência artificial para ENEM e concursos públicos." },
          { "@type": "Person", "@id": "https://www.chequetto.online/#sandro", name: "Sandro Chequetto", jobTitle: "Escritor e criador da Chequetto", sameAs: ["https://clubedeautores.com.br/livros/autores/59684229000135"] },
          { "@type": "SoftwareApplication", "@id": "https://www.chequetto.online/#app", name: "Chequetto AI — Professora Clara", alternateName: ["IA Chequetto", "Professora Clara"], applicationCategory: "EducationalApplication", operatingSystem: "Web", url: "https://www.chequetto.online/", description: "Tutoria inteligente para ENEM e concursos públicos, com diagnóstico de aprendizagem, plano de estudos, questões, simulados, redação e acompanhamento de evolução.", creator: { "@id": "https://www.chequetto.online/#sandro" }, audience: [{ "@type": "Audience", audienceType: "Estudantes do ENEM" }, { "@type": "Audience", audienceType: "Candidatos a concursos públicos" }], offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" } },
        ],
      }),
    }],
  }),
  component: Index,
});
function Index() {
  return (
    <>
      <FirstContact />
      <section
        aria-label="Acerto da Professora Clara na Mega-Sena da Virada 2026"
        className="mx-auto my-8 w-[calc(100%-2rem)] max-w-3xl rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/10 via-background to-emerald-500/10 px-5 py-6 text-center shadow-lg sm:my-10 sm:px-8 sm:py-8"
      >
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-amber-600 dark:text-amber-300">
          ACERTO DA PROFESSORA CLARA
        </p>
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          A Clara acertou a Mega-Sena 2026!
        </h2>
        <div className="my-5 flex flex-wrap items-center justify-center gap-2 sm:gap-3" aria-label="Números: 05, 15, 35, 49, 54 e 59">
          {["05", "15", "35", "49", "54", "59"].map((number) => (
            <span
              key={number}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-base font-extrabold tabular-nums text-emerald-700 shadow-sm dark:text-emerald-300 sm:h-14 sm:w-14 sm:text-lg"
            >
              {number}
            </span>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">Seis números. Acerto completo! 🎉</p>
      </section>
    </>
  );
}
