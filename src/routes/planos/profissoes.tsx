import { createFileRoute } from "@tanstack/react-router";
import { PlanDetailPage } from "../plans";

export const Route = createFileRoute("/planos/profissoes")({
  head: () => ({ meta: [{ title: "Plano Profissões | Chequetto AI" }] }),
  component: () => <PlanDetailPage planId="professionals" />,
});
