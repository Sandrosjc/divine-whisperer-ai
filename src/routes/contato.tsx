import { createFileRoute } from "@tanstack/react-router";
import { StandardInfoPage } from "@/components/StandardInfoPage";
export const Route = createFileRoute("/contato")({
  head: () => ({ meta: [
    { title: "Contato — Chequetto AI" },
    { name: "description", content: "Entre em contato com a equipe Chequetto para dúvidas, suporte, informações comerciais e solicitações sobre seus dados." },
    { property: "og:title", content: "Contato — Chequetto AI" },
    { property: "og:description", content: "Fale com a equipe Chequetto." },
    { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
  ] }),
  component: () => <StandardInfoPage title="Contato"><p>Para dúvidas, suporte, informações sobre planos ou solicitações relacionadas à privacidade, fale com a equipe Chequetto.</p><p><a className="font-semibold text-foreground underline" href="https://wa.me/5528999038527" target="_blank" rel="noreferrer">Conversar com a equipe pelo WhatsApp</a></p></StandardInfoPage>,
});
