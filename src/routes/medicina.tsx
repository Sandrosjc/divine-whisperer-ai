import { createContext, useContext, useState } from "react";
import { createFileRoute, Outlet } from "@tanstack/react-router";

export type MedicineProfile = "plantao" | "estudante" | "residencia";
type MedicineProfileContextValue = { profile: MedicineProfile; setProfile: (profile: MedicineProfile) => void };
const MedicineProfileContext = createContext<MedicineProfileContextValue | undefined>(undefined);

export function useMedicineProfileControls() {
  const value = useContext(MedicineProfileContext);
  if (!value) throw new Error("Os controles de Medicina exigem o layout /medicina.");
  return value;
}

export const Route = createFileRoute("/medicina")({
  component: MedicineLayout,
  head: () => ({ meta: [
    { title: "Chequetto Medicina Pro — ambiente médico" },
    { name: "description", content: "Ambiente Chequetto Medicina Pro para Plantão, Estudante e Residência." },
    { property: "og:title", content: "Chequetto Medicina Pro" },
    { property: "og:description", content: "Medicina IA, produção médica, ferramentas e aprendizado em um só lugar." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

function MedicineLayout() {
  const [profile, setProfile] = useState<MedicineProfile>("plantao");
  return <MedicineProfileContext.Provider value={{ profile, setProfile }}><Outlet /></MedicineProfileContext.Provider>;
}
