import { createFileRoute } from "@tanstack/react-router";
import { VendorLanding } from "@/components/VendorLanding";

export const Route = createFileRoute("/automacao")({
  head: () => ({
    meta: [
      { title: "Chequetto Automação — Atendimento e automação para negócios" },
      { name: "description", content: "Conheça as soluções de atendimento, QR Code e automação da Chequetto para negócios." },
      { name: "robots", content: "index,follow" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/automacao" }],
  }),
  component: AutomacaoRoute,
});

function AutomacaoRoute() {
  return <VendorLanding />;
}
