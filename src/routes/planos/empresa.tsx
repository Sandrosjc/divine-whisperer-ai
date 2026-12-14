import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/planos/empresa")({
  head: () => ({
    meta: [
      { title: "IA para Empresas e Negócios — Redução de Custos e Automação | Chequetto" },
      { name: "description", content: "A inteligência artificial brasileira mais acessível para sua empresa. Automatize atendimento, crie processos, otimize vendas e reduza custos operacionais com IA sob medida." },
      { name: "keywords", content: "IA para empresas, inteligência artificial corporativa, redução de custos com IA, automação empresarial, projetos de IA para negócios, preço de IA para empresas mais barato" },
      { property: "og:title", content: "IA para Empresas e Negócios — Chequetto" },
      { property: "og:description", content: "Converse com a Chequetto AI e conheça a experiência completa da plataforma." },
      { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
      { property: "og:description", content: "Implemente inteligência artificial na sua empresa com o melhor custo-benefício do mercado." },
      { property: "og:url", content: "https://www.chequetto.online/planos/empresa" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/planos/empresa" }],
  }),
  component: () => <FirstContact />,
});
