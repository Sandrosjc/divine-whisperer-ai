import { createFileRoute } from "@tanstack/react-router";
import { PlanDetailPage } from "../plans";

export const Route = createFileRoute("/planos/estudante")({
  head: () => ({ meta: [{ title: "Plano Estudante | Chequetto AI" }] }),
  component: () => <PlanDetailPage planId="student" />,
});
