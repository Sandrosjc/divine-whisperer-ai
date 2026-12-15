import { MessageCircle } from "lucide-react";

const WHATSAPP_URL =
  "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Gostaria%20de%20conhecer%20melhor%20a%20Chequetto%20AI.";

export function WhatsAppFloatingButton() {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Conversar com a Chequetto pelo WhatsApp"
      className="fixed bottom-24 right-4 z-[80] inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-[#25D366] p-0 text-white shadow-[0_6px_18px_rgba(37,211,102,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1ebe5d] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/40 sm:bottom-24 sm:right-5"
    >
      <img
        src="https://cdn.simpleicons.org/whatsapp/FFFFFF"
        alt=""
        aria-hidden="true"
        className="h-6 w-6 shrink-0"
        loading="eager"
      />
    </a>
  );
}
