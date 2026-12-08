import { createContext, useContext, useState } from "react";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { GraduationCap, Microscope, ShieldCheck, Stethoscope, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";

export type MedicineProfile = "estudante" | "residente" | "medico" | "pesquisador";

const MedicineProfileContext = createContext<MedicineProfile | undefined>(undefined);

export function useMedicineProfile() {
  const profile = useContext(MedicineProfileContext);
  if (profile === undefined) throw new Error("O perfil de Medicina exige o layout /medicina.");
  return profile;
}

const profiles = [
  { id: "estudante", label: "Estudante", icon: GraduationCap },
  { id: "residente", label: "Residente", icon: Activity },
  { id: "medico", label: "Médico Pro", icon: Stethoscope },
  { id: "pesquisador", label: "Pesquisador", icon: Microscope },
] as const;

export const Route = createFileRoute("/medicina")({
  component: MedicineLayout,
  head: () => ({
    meta: [
      { title: "Chequetto Medicina Pro — ambiente educacional médico" },
      { name: "description", content: "Conheça o ambiente educacional Chequetto Medicina Pro, com perfis de estudante, residente, médico e pesquisador. Ferramentas em desenvolvimento." },
      { property: "og:title", content: "Chequetto Medicina Pro — ambiente educacional médico" },
      { property: "og:description", content: "Um ambiente dedicado ao estudo e à pesquisa médica, em preparação para o lançamento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

// All theme variables and selectors stay inside this route's wrapper.
const medicineStyles = `
  .medicine-workspace {
    --background: #10191e;
    --foreground: #edf3f2;
    --card: #17262c;
    --card-foreground: var(--foreground);
    --primary: #d4af37;
    --primary-foreground: #10191e;
    --muted: #203239;
    --muted-foreground: #aabec1;
    --accent: #244047;
    --accent-foreground: var(--foreground);
    --border: #32494f;
    --input: var(--border);
    --ring: var(--primary);
    --gold: var(--primary);
    --medicine-clinical: #87d3c1;
    min-height: 100dvh;
    background: var(--background);
    color: var(--foreground);
    color-scheme: dark;
    padding-bottom: 112px;
    letter-spacing: 0;
  }
  .medicine-workspace h1, .medicine-workspace h2, .medicine-workspace h3 {
    color: var(--foreground);
    font-family: var(--font-sans);
    letter-spacing: 0;
  }
  .medicine-workspace .medicine-inner { width: min(1120px, 100%); margin-inline: auto; }
  .medicine-workspace .medicine-header { border-bottom: 1px solid var(--border); padding: 26px 28px 24px; }
  .medicine-workspace .medicine-brand-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .medicine-workspace .medicine-brand { display: flex; align-items: center; gap: 14px; min-width: 0; }
  .medicine-workspace .medicine-mark { width: 46px; height: 46px; display: grid; place-items: center; border: 1px solid var(--border); border-radius: 8px; color: var(--primary); flex-shrink: 0; }
  .medicine-workspace .medicine-brand-name { font-size: 20px; font-weight: 600; line-height: 1.4; }
  .medicine-workspace .medicine-eyebrow { color: var(--muted-foreground); font-size: 12px; font-weight: 500; }
  .medicine-workspace .medicine-status { color: var(--primary); border: 1px solid var(--primary); border-radius: 4px; padding: 4px 9px; font-size: 12px; white-space: nowrap; }
  .medicine-workspace .medicine-profile-label { margin: 26px 0 10px; color: var(--muted-foreground); font-size: 12px; }
  .medicine-workspace .medicine-profiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; max-width: 700px; }
  .medicine-workspace .medicine-profile { height: 46px; min-width: 0; padding-inline: 10px; color: var(--muted-foreground); background: transparent; border: 1px solid transparent; box-shadow: none; font-size: 13px; }
  .medicine-workspace .medicine-profile:hover { background: var(--accent); color: var(--foreground); }
  .medicine-workspace .medicine-profile[aria-pressed="true"] { color: var(--primary); border-color: var(--border); background: var(--card); }
  .medicine-workspace .medicine-main { padding: 44px 28px 24px; }
  .medicine-workspace .medicine-welcome { padding-bottom: 34px; border-bottom: 1px solid var(--border); }
  .medicine-workspace .medicine-kicker { color: var(--medicine-clinical); font-size: 12px; font-weight: 600; margin-bottom: 12px; }
  .medicine-workspace .medicine-welcome h1 { font-size: 32px; line-height: 1.25; font-weight: 600; margin-bottom: 14px; }
  .medicine-workspace .medicine-description { color: var(--muted-foreground); font-size: 15px; line-height: 1.75; max-width: 650px; }
  .medicine-workspace .medicine-section-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin: 30px 0 18px; }
  .medicine-workspace .medicine-section-heading h2 { font-size: 17px; font-weight: 600; }
  .medicine-workspace .medicine-section-heading p { font-size: 12px; color: var(--muted-foreground); }
  .medicine-workspace .medicine-tools { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
  .medicine-workspace .medicine-tool { position: relative; min-width: 0; padding: 22px; border: 1px solid var(--border); border-radius: 8px; background: var(--card); min-height: 214px; }
  .medicine-workspace .medicine-tool[data-priority="true"] { border-color: var(--medicine-clinical); }
  .medicine-workspace .medicine-tool-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 24px; color: var(--medicine-clinical); }
  .medicine-workspace .medicine-soon { color: var(--muted-foreground); font-size: 11px; }
  .medicine-workspace .medicine-tool h3 { font-size: 16px; font-weight: 600; margin-bottom: 8px; }
  .medicine-workspace .medicine-tool p { font-size: 13px; line-height: 1.7; color: var(--muted-foreground); }
  .medicine-workspace .medicine-priority { display: block; margin-top: 14px; color: var(--medicine-clinical); font-size: 11px; }
  .medicine-workspace .medicine-offer { margin-top: 38px; padding: 28px 0; border-top: 1px solid var(--border); display: grid; grid-template-columns: 1.3fr 1fr; gap: 32px; }
  .medicine-workspace .medicine-offer h2 { font-size: 20px; margin: 8px 0; font-weight: 600; }
  .medicine-workspace .medicine-offer p { color: var(--muted-foreground); font-size: 13px; line-height: 1.7; }
  .medicine-workspace .medicine-offer-label { color: var(--primary); font-size: 12px; }
  .medicine-workspace .medicine-price { color: var(--primary); font-size: 28px; font-weight: 600; margin: 10px 0; }
  .medicine-workspace .medicine-price span { color: var(--muted-foreground); font-size: 14px; font-weight: 400; }
  .medicine-workspace .medicine-demo { padding-left: 28px; border-left: 1px solid var(--border); }
  .medicine-workspace .medicine-demo h3 { font-size: 15px; margin: 8px 0 10px; font-weight: 600; }
  .medicine-workspace .medicine-disclaimer { position: fixed; inset: auto 0 0; z-index: 50; border-top: 1px solid var(--border); background: var(--background); padding: 16px 88px 16px 28px; }
  .medicine-workspace .medicine-disclaimer .medicine-inner { display: flex; align-items: flex-start; gap: 10px; }
  .medicine-workspace .medicine-disclaimer svg { color: var(--primary); flex-shrink: 0; margin-top: 2px; }
  .medicine-workspace .medicine-disclaimer p { color: var(--muted-foreground); font-size: 12px; line-height: 1.6; }
  @media (max-width: 767px) {
    .medicine-workspace { padding-bottom: 148px; }
    .medicine-workspace .medicine-header { padding: 22px 20px; }
    .medicine-workspace .medicine-main { padding: 30px 20px 20px; }
    .medicine-workspace .medicine-brand-name { font-size: 17px; }
    .medicine-workspace .medicine-profiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .medicine-workspace .medicine-profile { height: 48px; font-size: 13px; }
    .medicine-workspace .medicine-welcome h1 { font-size: 26px; }
    .medicine-workspace .medicine-tools { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .medicine-workspace .medicine-tool { padding: 18px; }
    .medicine-workspace .medicine-offer { grid-template-columns: 1fr; gap: 22px; }
    .medicine-workspace .medicine-demo { padding: 20px 0 0; border-left: 0; border-top: 1px solid var(--border); }
    .medicine-workspace .medicine-disclaimer { padding: 14px 20px; }
  }
  @media (max-width: 479px) {
    .medicine-workspace .medicine-tools { grid-template-columns: 1fr; }
    .medicine-workspace .medicine-tool { min-height: 190px; }
  }
`;

function MedicineLayout() {
  const [profile, setProfile] = useState<MedicineProfile>("estudante");

  return (
    <MedicineProfileContext.Provider value={profile}>
      <div className="medicine-workspace">
        <style>{medicineStyles}</style>
        <header className="medicine-header">
          <div className="medicine-inner">
            <div className="medicine-brand-row">
              <div className="medicine-brand">
                <div className="medicine-mark"><Stethoscope size={25} aria-hidden="true" /></div>
                <div>
                  <p className="medicine-brand-name">Chequetto Medicina Pro</p>
                  <p className="medicine-eyebrow">Estudo · Prática educacional · Pesquisa</p>
                </div>
              </div>
              <span className="medicine-status">Pré-lançamento</span>
            </div>
            <p id="medicine-profile-label" className="medicine-profile-label">Seu perfil</p>
            <div className="medicine-profiles" role="group" aria-labelledby="medicine-profile-label">
              {profiles.map(({ id, label, icon: Icon }) => (
                <Button key={id} type="button" variant="ghost" className="medicine-profile" aria-pressed={profile === id} onClick={() => setProfile(id)}>
                  <Icon aria-hidden="true" />{label}
                </Button>
              ))}
            </div>
          </div>
        </header>
        <main className="medicine-main"><div className="medicine-inner"><Outlet /></div></main>
        <footer className="medicine-disclaimer" aria-label="Aviso de responsabilidade">
          <div className="medicine-inner">
            <ShieldCheck size={17} aria-hidden="true" />
            <p>Ferramenta educacional e de apoio. Não substitui avaliação, diagnóstico ou decisão de profissional habilitado.</p>
          </div>
        </footer>
      </div>
    </MedicineProfileContext.Provider>
  );
}