import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/es")({
  head: () => ({
    meta: [
      { title: "Chequetto AI España | Chequetto" },
      { name: "description", content: "Habla con Chequetto AI en español." },
      { property: "og:title", content: "Chequetto AI España | Chequetto" },
      { property: "og:description", content: "Habla con Chequetto AI en español." },
      { property: "og:locale", content: "es" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/es" }],
  }),
  component: NationalChequetto,
});

function NationalChequetto() {
  return <FirstContact edition="es" />;
}
