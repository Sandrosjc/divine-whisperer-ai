import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";
export const Route = createFileRoute("/planos/gratis")({
  head: () => ({ meta: [
    { title: "Plano Grátis | Chequetto AI" },
    { name: "description", content: "Conheça a Chequetto AI gratuitamente e converse com a assistente brasileira." },
    { property: "og:title", content: "Plano Grátis | Chequetto AI" },
    { property: "og:description", content: "Conheça a Chequetto AI gratuitamente e converse com a assistente brasileira." },
    { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
  ] }),
  component: () => <FirstContact />,
});
