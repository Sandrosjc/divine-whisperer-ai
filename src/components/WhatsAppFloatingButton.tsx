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
      className="fixed bottom-5 right-5 z-[80] inline-flex min-h-14 items-center gap-3 rounded-full border border-white/25 bg-[#25D366] px-5 py-3 text-sm font-bold text-white shadow-[0_10px_30px_rgba(37,211,102,0.35)] transition-all duration-200 hover:-translate-y-1 hover:bg-[#1ebe5d] hover:shadow-[0_14px_34px_rgba(37,211,102,0.45)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/40 sm:bottom-6 sm:right-6"
    >
      <img
        src="https://cdn.simpleicons.org/whatsapp/FFFFFF"
        alt=""
        aria-hidden="true"
        className="h-7 w-7 shrink-0"
        loading="eager"
      />
      <span className="whitespace-nowrap">Fale pelo WhatsApp</span>
    </a>
  );
}
