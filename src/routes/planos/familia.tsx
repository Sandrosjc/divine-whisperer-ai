import { createFileRoute } from "@tanstack/react-router";
import { PlanDetailPage } from "../plans";

export const Route = createFileRoute("/planos/familia")({
  head: () => ({ meta: [{ title: "Plano Família | Chequetto AI" }] }),
  component: () => <PlanDetailPage planId="family" />,
});
