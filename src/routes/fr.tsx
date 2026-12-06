import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/fr")({
  head: () => ({
    meta: [
      { title: "Chequetto AI France | Chequetto" },
      { name: "description", content: "Discutez avec Chequetto AI en français." },
      { property: "og:title", content: "Chequetto AI France | Chequetto" },
      { property: "og:description", content: "Discutez avec Chequetto AI en français." },
      { property: "og:locale", content: "fr" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/fr" }],
  }),
  component: NationalChequetto,
});

function NationalChequetto() {
  return <FirstContact edition="fr" />;
}
