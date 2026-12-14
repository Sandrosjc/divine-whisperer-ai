import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/planos/familia")({
  head: () => ({ meta: [{ title: "Plano Família | Chequetto AI" }] }),
  component: () => <FirstContact />,
});
