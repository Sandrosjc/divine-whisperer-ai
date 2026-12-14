import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/planos/familia")({
  head: () => ({ meta: [
      { title: "Chequetto AI — experiência completa" },
      { name: "description", content: "Converse com a Chequetto AI e conheça a experiência completa da plataforma." },
      { property: "og:title", content: "Chequetto AI — experiência completa" },
      { property: "og:description", content: "Inteligência artificial brasileira para apoiar seu dia a dia." },
      { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },{ title: "Plano Família | Chequetto AI" }] }),
  component: () => <FirstContact />,
});
