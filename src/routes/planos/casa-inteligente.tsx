import { createFileRoute } from "@tanstack/react-router";
import { PlanDetailPage } from "../plans";

export const Route = createFileRoute("/planos/casa-inteligente")({
  head: () => ({ meta: [{ title: "Plano Casa Inteligente | Chequetto AI" }] }),
  component: () => <PlanDetailPage planId="smart-home" />,
});
