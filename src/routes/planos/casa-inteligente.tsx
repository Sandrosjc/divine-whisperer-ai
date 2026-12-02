import { createFileRoute } from "@tanstack/react-router";
import { PlanDetailPage } from "../plans";

export const Route = createFileRoute("/planos/casa-inteligente")({
  head: () => ({
    meta: [
      { title: "Plano Casa Inteligente — Economia Doméstica e Automação Residencial | Chequetto" },
      { name: "description", content: "Reduza de 30% a 60% os gastos domésticos, organize a rotina familiar e aprenda a usar tecnologias residenciais com a Chequetto." },
      { property: "og:title", content: "Casa Inteligente e Economia Familiar | Chequetto" },
      { property: "og:url", content: "https://www.chequetto.online/planos/casa-inteligente" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/planos/casa-inteligente" }],
  }),
  component: () => <PlanDetailPage planId="smart-home" />,
});
