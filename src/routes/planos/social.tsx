import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";
export const Route = createFileRoute("/planos/social")({
  head: () => ({ meta: [
    { title: "Plano Social | Chequetto AI" },
    { name: "description", content: "IA para comunicação, criatividade, organização pessoal e produtividade." },
    { property: "og:title", content: "Plano Social | Chequetto AI" },
    { property: "og:description", content: "IA para comunicação, criatividade, organização pessoal e produtividade." },
    { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
  ] }),
  component: () => <FirstContact />,
});
