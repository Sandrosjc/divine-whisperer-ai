import { createContext, useContext, useState } from "react";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { GraduationCap, ShieldCheck, Stethoscope, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";

export type MedicineProfile = "plantao" | "estudante" | "residente";
const MedicineProfileContext = createContext<{ profile: MedicineProfile; setProfile: (profile: MedicineProfile) => void } | undefined>(undefined);
export function useMedicineProfile() {
  const context = useContext(MedicineProfileContext);
  if (context === undefined) throw new Error("O perfil de Medicina exige o layout /medicina.");
  return context.profile;
}
export function useSetMedicineProfile() {
  const context = useContext(MedicineProfileContext);
  if (context === undefined) throw new Error("O perfil de Medicina exige o layout /medicina.");
  return context.setProfile;
}
const profiles = [
  { id: "plantao", label: "Plantão", icon: Stethoscope },
  { id: "estudante", label: "Estudante", icon: GraduationCap },
  { id: "residente", label: "Residência", icon: Activity },
] as const;

export const Route = createFileRoute("/medicina")({
  component: MedicineLayout,
  head: () => ({
    meta: [
      { title: "Chequetto Medicina Pro — inteligência médica" },
      { name: "description", content: "Ambiente Chequetto Medicina Pro para apoio educacional, estudo e organização da prática médica." },
      { property: "og:title", content: "Chequetto Medicina Pro" },
      { property: "og:description", content: "Inteligência médica com revisão documental e segurança em cada etapa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const medicineStyles = `
.medicine-workspace{--navy:#102b59;--blue:#17639b;--teal:#079b9a;--pale:#eaf6fc;--line:#c9e0f2;min-height:100dvh;background:linear-gradient(135deg,#eaf7ff,#f8fcff 55%,#e8f5fc);color:var(--navy);padding-bottom:90px;font-family:var(--font-sans),sans-serif}
.medicine-workspace *{box-sizing:border-box}
.medicine-workspace h1,.medicine-workspace h2,.medicine-workspace h3{color:var(--navy);letter-spacing:0}
.medicine-workspace .medicine-shell{width:min(1600px,100%);margin:auto;padding:14px}
.medicine-workspace .medicine-banner{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:18px 24px;border:1px solid #d5eafa;border-radius:22px;background:rgba(255,255,255,.9);box-shadow:0 8px 28px #1b5d8b12}
.medicine-workspace .medicine-brand{display:flex;align-items:center;gap:12px;min-width:210px}
.medicine-workspace .medicine-logo{display:grid;place-items:center;width:54px;height:54px;border-radius:18px;background:#e0f7f7;color:var(--teal)}
.medicine-workspace .medicine-brand strong{display:block;font-family:Georgia,serif;font-size:24px;line-height:1.05}
.medicine-workspace .medicine-brand small{color:var(--blue);font-weight:800;letter-spacing:1.4px}
.medicine-workspace .medicine-banner-copy{font-size:clamp(16px,2vw,25px);font-weight:800;line-height:1.25;max-width:470px}
.medicine-workspace .medicine-banner-copy span{color:var(--teal)}
.medicine-workspace .medicine-security{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:700}
.medicine-workspace .medicine-security svg{color:var(--teal);flex-shrink:0}
.medicine-workspace .medicine-auth{display:flex;gap:8px}
.medicine-workspace .medicine-auth a{display:inline-flex;align-items:center;justify-content:center;padding:10px 16px;border:1px solid var(--line);border-radius:999px;background:white;color:var(--navy);font-weight:700;text-decoration:none}
.medicine-workspace .medicine-auth a:last-child{background:#e5a900;color:#fff;border-color:#e5a900}
.medicine-workspace .medicine-grid{display:grid;grid-template-columns:240px minmax(0,1fr) 270px;gap:14px;margin-top:14px;align-items:start}
.medicine-workspace .medicine-panel{background:rgba(255,255,255,.94);border:1px solid #d5eafa;border-radius:22px;box-shadow:0 7px 24px #1b5d8b10}
.medicine-workspace .medicine-sidebar{padding:14px}
.medicine-workspace .medicine-user{display:flex;align-items:center;gap:10px;padding:10px;border-radius:14px;background:#f2f9fe;margin-bottom:14px}
.medicine-workspace .medicine-avatar{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:#dceeff;color:#397eb4}
.medicine-workspace .medicine-nav-title{margin:14px 6px 6px;font-size:12px;font-weight:800;color:#52708e;text-transform:uppercase}
.medicine-workspace .medicine-nav-item{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border-radius:11px;color:#25456e;font-size:13px;font-weight:600;text-decoration:none}
.medicine-workspace .medicine-nav-item svg{color:#176c9e;flex-shrink:0}
.medicine-workspace .medicine-nav-item.active{background:#d8f6f4;color:#075b73}
.medicine-workspace .medicine-main{padding:18px;min-height:650px;display:flex;flex-direction:column;gap:14px}
.medicine-workspace .medicine-main-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 2px 12px;border-bottom:1px solid #e3eff8}
.medicine-workspace .medicine-main-title{display:flex;align-items:center;gap:12px}
.medicine-workspace .medicine-title-icon{display:grid;place-items:center;width:44px;height:44px;border-radius:14px;background:#e1f5fb;color:#087b98}
.medicine-workspace .medicine-main-title h1{font-size:22px;font-weight:800}
.medicine-workspace .medicine-main-title p{font-size:12px;color:#54708b}
.medicine-workspace .medicine-online{padding:7px 12px;border-radius:999px;background:#e8fbef;color:#168344;font-size:12px;font-weight:800}
.medicine-workspace .medicine-profiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
.medicine-workspace .medicine-profile{height:58px;border:1px solid #bcd8f2;border-radius:999px;background:#f3f8ff;color:#164b83;font-size:15px;font-weight:800;box-shadow:0 3px 9px #164b8310}
.medicine-workspace .medicine-profile[aria-pressed=true]{background:linear-gradient(110deg,#08a99d,#087f88);border-color:#078f91;color:#fff}
.medicine-workspace .medicine-chat{flex:1;min-height:330px;display:flex;align-items:center;justify-content:center;text-align:center;padding:28px 12px}
.medicine-workspace .medicine-chat h2{font-size:clamp(23px,3vw,34px);font-weight:800;margin:12px 0 8px}
.medicine-workspace .medicine-chat p{color:#385a83;font-size:17px;line-height:1.55}
.medicine-workspace .medicine-composer{display:flex;align-items:center;gap:10px;padding:14px;border:1px solid #bcd8f2;border-radius:18px;background:#f7fbff;color:#24648e}
.medicine-workspace .medicine-composer span{flex:1;font-size:14px;color:#58718d}
.medicine-workspace .medicine-composer-note{font-size:11px;color:#7b8fa5;padding:0 4px}
.medicine-workspace .medicine-right{padding:16px;display:flex;flex-direction:column;gap:12px}
.medicine-workspace .medicine-right h2{font-size:17px;font-weight:800;margin-bottom:2px}
.medicine-workspace .medicine-stat{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px;border:1px solid #d6e7f5;border-radius:16px;background:#fafdff}
.medicine-workspace .medicine-stat strong{display:block;font-size:13px}
.medicine-workspace .medicine-stat small{display:block;margin-top:5px;color:#58718d;font-size:12px}
.medicine-workspace .medicine-new{display:flex;align-items:center;justify-content:center;gap:8px;padding:13px;border-radius:16px;background:#e7f6ff;color:#14618f;font-size:13px;font-weight:800}
.medicine-workspace .medicine-disclaimer{position:fixed;z-index:20;inset:auto 0 0;padding:12px 18px;border-top:1px solid #d4e6f4;background:rgba(255,255,255,.96);color:#536d87;font-size:12px;text-align:center}
@media(max-width:1100px){.medicine-workspace .medicine-grid{grid-template-columns:210px minmax(0,1fr)}.medicine-workspace .medicine-right{grid-column:1/-1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:stretch}.medicine-workspace .medicine-right h2{grid-column:1/-1}}
@media(max-width:760px){.medicine-workspace .medicine-shell{padding:8px}.medicine-workspace .medicine-banner{padding:14px;flex-wrap:wrap}.medicine-workspace .medicine-banner-copy{order:3;max-width:none;width:100%}.medicine-workspace .medicine-security{display:none}.medicine-workspace .medicine-grid{grid-template-columns:1fr}.medicine-workspace .medicine-sidebar{order:2}.medicine-workspace .medicine-main{order:1;min-height:560px;padding:14px}.medicine-workspace .medicine-right{order:3;grid-template-columns:1fr}.medicine-workspace .medicine-right h2{grid-column:auto}.medicine-workspace .medicine-profiles{gap:6px}.medicine-workspace .medicine-profile{height:52px;font-size:12px;padding:4px}.medicine-workspace .medicine-main-title h1{font-size:19px}.medicine-workspace .medicine-chat{min-height:260px}.medicine-workspace .medicine-auth a{padding:8px 11px;font-size:12px}}
@media(max-width:390px){.medicine-workspace .medicine-brand strong{font-size:20px}.medicine-workspace .medicine-logo{width:44px;height:44px}.medicine-workspace .medicine-profile{font-size:11px}}
`;

function MedicineLayout() {
  const [profile, setProfile] = useState<MedicineProfile>("plantao");
  return (
    <MedicineProfileContext.Provider value={{ profile, setProfile }}>
      <div className="medicine-workspace">
        <style>{medicineStyles}</style>
        <div className="medicine-shell">
          <header className="medicine-banner">
            <div className="medicine-brand">
              <div className="medicine-logo"><Stethoscope size={30} /></div>
              <div><strong>Chequetto</strong><small>MEDICINA PRO</small></div>
            </div>
            <div className="medicine-banner-copy">Inteligência médica com revisão documental e <span>segurança em cada etapa.</span></div>
            <div className="medicine-security"><ShieldCheck size={36}/><span>Segurança e responsabilidade<br/>com apoio de IA</span></div>
            <div className="medicine-auth"><a href="/auth">Entrar</a><a href="/auth">Criar conta</a></div>
          </header>
          <div className="medicine-grid">
            <nav className="medicine-panel medicine-sidebar" aria-label="Menu Medicina Pro">
              <div className="medicine-user"><div className="medicine-avatar">👤</div><div><strong>Meu Perfil</strong><div><small>Área médica</small></div></div></div>
              <p className="medicine-nav-title">Menu principal</p>
              <a className="medicine-nav-item active" href="/medicina/"><span>⌂</span> Início</a>
              <a className="medicine-nav-item" href="/medicina/"><Stethoscope size={17}/> Medicina IA</a>
              <p className="medicine-nav-title">Produção médica</p>
              <div className="medicine-nav-item"><Activity size={17}/> SOAP Pro</div>
              <div className="medicine-nav-item"><Activity size={17}/> Passagem de Plantão</div>
              <div className="medicine-nav-item"><Activity size={17}/> Criar artigos</div>
              <div className="medicine-nav-item"><Activity size={17}/> Redes sociais</div>
              <p className="medicine-nav-title">Ferramentas</p>
              <div className="medicine-nav-item"><Activity size={17}/> Calculadoras</div>
              <div className="medicine-nav-item"><Activity size={17}/> Farmacologia</div>
              <div className="medicine-nav-item"><Activity size={17}/> Exames</div>
              <div className="medicine-nav-item"><Activity size={17}/> Dicionário</div>
              <p className="medicine-nav-title">Pesquisa e aprendizado</p>
              <div className="medicine-nav-item"><Activity size={17}/> Pesquisa científica</div>
              <div className="medicine-nav-item"><GraduationCap size={17}/> Professor IA</div>
              <div className="medicine-nav-item"><Activity size={17}/> Simulados</div>
              <div className="medicine-nav-item active"><Activity size={17}/> Minha biblioteca</div>
            </nav>
            <main className="medicine-panel medicine-main"><Outlet/></main>
            <aside className="medicine-panel medicine-right">
              <h2>Visão geral da sessão</h2>
              <div className="medicine-stat"><div><strong>Status do Plantão</strong><small>Área demonstrativa</small></div><Activity size={18}/></div>
              <div className="medicine-stat"><div><strong>Caso clínico recente</strong><small>Nenhum caso nesta sessão</small></div></div>
              <div className="medicine-stat"><div><strong>Documentos analisados</strong><small>0 arquivos nesta sessão</small></div></div>
              <div className="medicine-new"><Activity size={18}/> Nova consulta com IA</div>
            </aside>
          </div>
        </div>
        <footer className="medicine-disclaimer">Ambiente de apoio educacional e organização. Não substitui avaliação, diagnóstico ou decisão de profissional habilitado. Os recursos demonstrativos ainda dependem de integração.</footer>
      </div>
    </MedicineProfileContext.Provider>
  );
}
