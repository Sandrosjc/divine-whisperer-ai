import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/assistente")({
  head: () => ({ meta: [{ title: "Assistente Chequetto AI" }, { name: "description", content: "Converse com a inteligência artificial Chequetto." }] }),
  component: () => <FirstContact />,
});
