import { createFileRoute, Outlet } from "@tanstack/react-router";
import { MedicineProfileProvider } from "@/lib/medicina-context";

export const Route = createFileRoute("/medicina")({
  component: MedicineLayout,
  head: () => ({ meta: [
    { title: "Chequetto Medicina Pro — ambiente médico" },
    { name: "description", content: "Ambiente Chequetto Medicina Pro para Plantão, Estudante e Residência." },
    { property: "og:title", content: "Chequetto Medicina Pro" },
    { property: "og:description", content: "Medicina IA, produção médica, ferramentas e aprendizado em um só lugar." },
    { property: "og:type", content: "website" },
    { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

function MedicineLayout() {
  return <MedicineProfileProvider><Outlet /></MedicineProfileProvider>;
}
