import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/planos/profissoes")({
  head: () => ({
    meta: [
      { title: "IA para Profissionais Liberais e Autônomos — Atendimento e Propostas | Chequetto" },
      { name: "description", content: "Inteligência artificial para advogados, consultores, corretores e autônomos. Organize clientes, automatize follow-ups e crie propostas comerciais irresistíveis." },
      { name: "keywords", content: "IA para profissionais liberais, IA para autônomos, inteligência artificial para vendas, atendimento automático com IA, propostas comerciais" },
      { property: "og:title", content: "IA para Profissionais Liberais — Chequetto" },
      { property: "og:description", content: "Converse com a Chequetto AI e conheça a experiência completa da plataforma." },
      { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
      { property: "og:description", content: "Multiplique sua produtividade profissional e feche mais contratos com IA." },
      { property: "og:url", content: "https://www.chequetto.online/planos/profissoes" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/planos/profissoes" }],
  }),
  component: () => <FirstContact />,
});
