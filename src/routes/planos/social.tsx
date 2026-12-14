import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/planos/social")({
  head: () => ({ meta: [{ title: "Plano Social | Chequetto AI" }] }),
  component: () => <FirstContact />,
});
