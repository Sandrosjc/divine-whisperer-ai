import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/planos/culinario")({
  head: () => ({
    meta: [
      { title: "Plano Culinário — Receitas, Técnicas e Planejamento | Chequetto AI" },
      { name: "description", content: "Crie receitas com o que tem em casa, aprenda técnicas culinárias, adapte ingredientes e organize cardápios com a assistente Culinária Chequetto." },
      { property: "og:title", content: "Plano Culinário | Chequetto AI" },
      { property: "og:description", content: "Receitas, técnicas culinárias, substituições de ingredientes e planejamento de cardápios com a Chequetto." },
      { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
      { property: "og:url", content: "https://www.chequetto.online/planos/culinario" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/planos/culinario" }],
  }),
  component: () => <FirstContact />,
});
