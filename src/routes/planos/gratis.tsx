import { createFileRoute } from "@tanstack/react-router";
import { PlanDetailPage } from "../plans";

export const Route = createFileRoute("/planos/gratis")({
  head: () => ({ meta: [{ title: "Plano Grátis | Chequetto AI" }] }),
  component: () => <PlanDetailPage planId="free" />,
});
