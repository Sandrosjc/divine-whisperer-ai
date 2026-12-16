import { createFileRoute } from "@tanstack/react-router";
import { VendorLanding } from "@/components/VendorLanding";

export const Route = createFileRoute("/vendedor")({
  head: () => ({ meta: [{ title: "Vendedor QR Chequetto — Atendimento e automação para negócios" }] }),
  component: VendorRoute,
});

function VendorRoute() {
  return <VendorLanding />;
}
