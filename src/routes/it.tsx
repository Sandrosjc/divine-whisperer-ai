import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/it")({
  head: () => ({
    meta: [
      { title: "Chequetto AI Italia | Chequetto" },
      { name: "description", content: "Parla con Chequetto AI in italiano." },
      { property: "og:title", content: "Chequetto AI Italia | Chequetto" },
      { property: "og:description", content: "Parla con Chequetto AI in italiano." },
      { property: "og:locale", content: "it" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/it" }],
  }),
  component: NationalChequetto,
});

function NationalChequetto() {
  return <FirstContact edition="it" />;
}
