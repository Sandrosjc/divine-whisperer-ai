import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/en")({
  head: () => ({
    meta: [
      { title: "Chequetto AI USA | Chequetto" },
      { name: "description", content: "Talk to Chequetto AI in English." },
      { property: "og:title", content: "Chequetto AI USA | Chequetto" },
      { property: "og:description", content: "Talk to Chequetto AI in English." },
      { property: "og:locale", content: "en" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/en" }],
  }),
  component: NationalChequetto,
});

function NationalChequetto() {
  return <FirstContact edition="en" />;
}
