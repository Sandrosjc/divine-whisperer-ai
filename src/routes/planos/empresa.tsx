import { createFileRoute } from "@tanstack/react-router";
import { PlanDetailPage } from "../plans";

export const Route = createFileRoute("/planos/empresa")({
  head: () => ({ meta: [{ title: "Plano Empresa | Chequetto AI" }] }),
  component: () => <PlanDetailPage planId="business" />,
});
