import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({
    meta: [
      { title: "Chat — Chequetto" },
      { name: "description", content: "Converse com a Chequetto, sua parceira de inteligência artificial." },
      { property: "og:title", content: "Chat — Chequetto" },
      { property: "og:description", content: "Converse com a Chequetto." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Chat,
});

function Chat() {
  return <FirstContact />;
}
