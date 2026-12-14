import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/planos/casa-inteligente")({
  head: () => ({
    meta: [
      { title: "Plano Casa Inteligente — Economia Doméstica e Automação Residencial | Chequetto" },
      { name: "description", content: "Reduza de 30% a 60% os gastos domésticos, organize a rotina familiar e aprenda a usar tecnologias residenciais com a Chequetto." },
      { property: "og:title", content: "Casa Inteligente e Economia Familiar | Chequetto" },
      { property: "og:description", content: "Organize a rotina da casa e explore possibilidades de automação residencial com a Chequetto." },
      { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
      { property: "og:url", content: "https://www.chequetto.online/planos/casa-inteligente" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/planos/casa-inteligente" }],
  }),
  component: () => <FirstContact />,
});
