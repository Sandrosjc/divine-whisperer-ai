import { createFileRoute } from "@tanstack/react-router";
import { PlanDetailPage } from "../plans";

export const Route = createFileRoute("/planos/social")({
  head: () => ({ meta: [{ title: "Plano Social | Chequetto AI" }] }),
  component: () => <PlanDetailPage planId="social" />,
});
