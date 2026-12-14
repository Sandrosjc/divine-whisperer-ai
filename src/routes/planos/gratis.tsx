import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/planos/gratis")({
  head: () => ({ meta: [{ title: "Plano Grátis | Chequetto AI" }] }),
  component: () => <FirstContact />,
});
