import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/de")({
  head: () => ({
    meta: [
      { title: "Chequetto AI Deutschland | Chequetto" },
      { name: "description", content: "Chatten Sie mit Chequetto AI auf Deutsch." },
      { property: "og:title", content: "Chequetto AI Deutschland | Chequetto" },
      { property: "og:description", content: "Chatten Sie mit Chequetto AI auf Deutsch." },
      { property: "og:locale", content: "de" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/de" }],
  }),
  component: NationalChequetto,
});

function NationalChequetto() {
  return <FirstContact edition="de" />;
}
