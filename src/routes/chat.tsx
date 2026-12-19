import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "Converse com a Professora Clara | Chequetto" },
      { name: "description", content: "Converse com a Professora Clara e tire suas dúvidas sobre ENEM e concursos públicos." },
    ],
  }),
  component: ChatPage,
});

function ChatPage() {
  return (
    <div className="clara-chat-page">
      <style>{`
        .clara-chat-page .chequetto-topbar,
        .clara-chat-page .chequetto-sidebar,
        .clara-chat-page .chequetto-drawer-scrim,
        .clara-chat-page .chequetto-banner,
        .clara-chat-page .chequetto-hero,
        .clara-chat-page .chequetto-quick-section,
        .clara-chat-page .chequetto-footer { display: none !important; }
        .clara-chat-page .chequetto-app { min-height: 100dvh; }
        .clara-chat-page .chequetto-shell { display: block !important; min-height: 100dvh; }
        .clara-chat-page .chequetto-workspace { width: 100% !important; min-width: 0; }
        .clara-chat-page .chequetto-content { width: 100%; max-width: 980px; min-height: 100dvh; margin: 0 auto; padding-top: 28px; }
        .clara-chat-page .chequetto-chat-area { min-height: 55dvh; }
        .clara-chat-page .chequetto-input-bar { position: sticky; bottom: 0; z-index: 5; background: #f6fbfa; }
      `}</style>
      <FirstContact />
    </div>
  );
}
