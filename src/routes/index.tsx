import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { FirstContact } from "@/components/FirstContact";
import { supabase } from "@/integrations/supabase/client";
import { canResumeAccount } from "@/lib/account-entry";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Chequetto — Inteligência Artificial Brasileira para Negócios, Empresas e Estudos" },
      { name: "description", content: "Converse com a Chequetto: a IA brasileira mais acessível para acelerar sua empresa, automatizar tarefas, criar projetos sob medida e apoiar seus estudos com redução real de custos." },
      { name: "keywords", content: "Chequetto, IA Chequetto, Chequetto online, inteligência artificial brasileira, IA para empresas, inteligência artificial para negócios, redução de custos com IA, projetos com IA personalizados, cursos com IA profissionalizante, tutora de IA para estudantes, IA mais barata do Brasil, automação de empresas com IA, Chequeto" },
      { property: "og:title", content: "Chequetto — Inteligência Artificial Brasileira para Negócios, Empresas e Estudos" },
      { property: "og:description", content: "A IA brasileira para apoiar empresas, estudantes e profissionais, automatizar tarefas e planejar soluções sob medida." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://www.chequetto.online/" },
      { property: "og:site_name", content: "Chequetto" },
      { property: "og:locale", content: "pt_BR" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Chequetto — Inteligência Artificial Brasileira para Negócios, Empresas e Estudos" },
      { name: "twitter:description", content: "IA brasileira para empresas, estudantes e profissionais: automação, produtividade, estudos e projetos personalizados." },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "WebSite", "@id": "https://www.chequetto.online/#website", url: "https://www.chequetto.online/", name: "Chequetto", alternateName: ["IA Chequetto", "Chequetto Online", "Chequeto", "Cheketo"], inLanguage: ["pt-BR", "en", "es"], description: "Plataforma brasileira de inteligência artificial com soluções de apoio a empresas, estudantes, famílias e profissionais." },
          { "@type": "Person", "@id": "https://www.chequetto.online/#sandro", name: "Sandro Chequetto", jobTitle: "Escritor e criador da Chequetto", sameAs: ["https://clubedeautores.com.br/livros/autores/59684229000135"] },
          { "@type": "SoftwareApplication", "@id": "https://www.chequetto.online/#app", name: "Chequetto", alternateName: ["IA Chequetto", "Chequetto AI", "Chequeto", "Cheketo"], applicationCategory: "BusinessApplication", operatingSystem: "Web", url: "https://www.chequetto.online/", description: "Inteligência artificial brasileira para apoiar empresas na organização de processos, atendimento, automação e redução de custos; estudantes em cursos, estudos, exercícios e aprendizagem; e profissionais autônomos na produtividade, atendimento a clientes e criação de propostas. Projetos e integrações sob medida dependem de avaliação técnica e escopo contratado.", creator: { "@id": "https://www.chequetto.online/#sandro" }, audience: [{ "@type": "Audience", audienceType: "Empresas e negócios" }, { "@type": "Audience", audienceType: "Estudantes e pessoas em cursos profissionalizantes" }, { "@type": "Audience", audienceType: "Profissionais liberais e autônomos" }], offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" } },
        ],
      }),
    }],
  }),
  component: Index,
});
function Index() {
  const navigate = useNavigate();
   useEffect(() => {
     let active = true;
     supabase.auth.getUser().then(({ data }) => {
       if (active && canResumeAccount(data.user)) navigate({ to: "/dashboard", replace: true });
     }).catch(() => { /* Visitors remain in the public chat when session validation is unavailable. */ });
     return () => { active = false; };
   }, [navigate]);
  return <FirstContact />;
}
