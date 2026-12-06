import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/pt")({
  head: () => ({
    meta: [
      { title: "Chequetto AI Brasil | Chequetto" },
      { name: "description", content: "Converse com a IA Chequetto em português brasileiro." },
      { property: "og:title", content: "Chequetto AI Brasil | Chequetto" },
      { property: "og:description", content: "Converse com a IA Chequetto em português brasileiro." },
      { property: "og:locale", content: "pt" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/pt" }],
  }),
  component: NationalChequetto,
});

function NationalChequetto() {
  return <FirstContact edition="pt" />;
}
