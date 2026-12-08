import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, MessageSquare, GraduationCap, Stethoscope, Send, Paperclip, Mic } from "lucide-react";
import { useMedicineProfile, useSetMedicineProfile, type MedicineProfile } from "./medicina";
import type { ReactNode } from "react";

export const Route = createFileRoute("/medicina/")({
  component: MedicineDashboard,
  head: () => ({ meta: [{ title: "Chequetto Medicina Pro — painel médico" }] }),
});

const modeCopy: Record<MedicineProfile, { title: string; subtitle: string }> = {
  plantao: { title: "Como posso ajudar hoje?", subtitle: "Organize uma dúvida ou descreva um cenário para apoio informativo. Revise qualquer conteúdo antes de usar." },
  estudante: { title: "Vamos estudar medicina?", subtitle: "Faça uma pergunta, revise um conceito ou pratique com conteúdo educacional." },
  residente: { title: "Aprofunde seu raciocínio clínico", subtitle: "Explore conceitos e casos educacionais, mantendo a avaliação profissional como referência." },
};

function MedicineDashboard() {
  const profile = useMedicineProfile();
  const copy = modeCopy[profile];
  const setProfile = useSetMedicineProfile();
  return (
    <>
      <div className="medicine-main-head">
        <div className="medicine-main-title"><div className="medicine-title-icon"><Stethoscope size={28}/></div><div><h1>Medicina IA</h1><p>Seu assistente médico inteligente</p></div></div>
        <span className="medicine-online">● Ambiente demonstrativo</span>
      </div>
      <div className="medicine-profiles" role="group" aria-label="Escolha o contexto">
        <ModeButton id="plantao" current={profile} label="Plantão" icon={<Stethoscope size={22}/>} onSelect={setProfile} />
        <ModeButton id="estudante" current={profile} label="Estudante" icon={<GraduationCap size={22}/>} onSelect={setProfile} />
        <ModeButton id="residente" current={profile} label="Residência" icon={<BookOpen size={22}/>} onSelect={setProfile} />
      </div>
      <section className="medicine-chat" aria-live="polite">
        <div><MessageSquare size={62} color="#b7d4ed"/><h2>{copy.title}</h2><p>{copy.subtitle}</p></div>
      </section>
      <div className="medicine-composer"><Paperclip size={20}/><span>O campo de conversa será conectado à IA médica nesta etapa de integração.</span><Mic size={20}/><Send size={22}/></div>
      <p className="medicine-composer-note">Prévia da interface responsiva — envio de mensagens e anexos ainda não está ativado.</p>
    </>
  );
}

function ModeButton({ id, current, label, icon, onSelect }: { id: MedicineProfile; current: MedicineProfile; label: string; icon: ReactNode; onSelect: (profile: MedicineProfile) => void }) {
  return <button type="button" className="medicine-profile" aria-pressed={current === id} onClick={() => onSelect(id)}>{icon}{label}</button>;
}
