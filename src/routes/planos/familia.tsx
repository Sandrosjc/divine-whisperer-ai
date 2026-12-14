import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";
export const Route = createFileRoute("/planos/familia")({
  head: () => ({ meta: [
    { title: "Plano Família | Chequetto AI" },
    { name: "description", content: "IA para organizar a rotina, o planejamento e as tarefas da família." },
    { property: "og:title", content: "Plano Família | Chequetto AI" },
    { property: "og:description", content: "IA para organizar a rotina, o planejamento e as tarefas da família." },
    { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
  ] }),
  component: () => <FirstContact />,
});
