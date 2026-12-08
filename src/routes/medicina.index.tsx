import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, ClipboardList, MessageSquare, Microscope, Pill } from "lucide-react";
import { useMedicineProfile, type MedicineProfile } from "./medicina";

export const Route = createFileRoute("/medicina/")({
  component: MedicineDashboard,
  head: () => ({
    meta: [
      { title: "Chequetto Medicina Pro — painel de estudo e pesquisa" },
      { name: "description", content: "Explore o painel inicial do Chequetto Medicina Pro. Perfis educacionais personalizados, ferramentas previstas e oferta de lançamento planejada de R$ 59,90/mês." },
      { property: "og:title", content: "Chequetto Medicina Pro — painel de estudo e pesquisa" },
      { property: "og:description", content: "Medicina IA, Farmacologia, Dicionário, Casos Clínicos e Pesquisa Científica: conheça as ferramentas previstas para o lançamento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const tools = [
  { id: "ia", name: "Medicina IA", icon: MessageSquare, description: "Discussões educacionais e explicações de conceitos médicos, adaptadas ao seu momento de formação." },
  { id: "farmaco", name: "Farmacologia", icon: Pill, description: "Estudo de mecanismos de ação, classes de medicamentos e princípios de farmacologia." },
  { id: "dicionario", name: "Dicionário", icon: BookOpen, description: "Terminologia médica, conceitos fundamentais e definições para acompanhar seus estudos." },
  { id: "casos", name: "Casos Clínicos", icon: ClipboardList, description: "Casos simulados para exercitar raciocínio clínico em um ambiente exclusivamente educacional." },
  { id: "pesquisa", name: "Pesquisa Científica", icon: Microscope, description: "Apoio à leitura crítica, à metodologia científica e à organização de referências." },
] as const;

const profileContent: Record<MedicineProfile, { greeting: string; description: string; focus: string; priorities: readonly string[] }> = {
  estudante: {
    greeting: "Bem-vindo, estudante.",
    description: "Cada conceito bem compreendido é um passo na sua formação. Seu espaço começa pelos fundamentos, pela terminologia e pelo raciocínio médico.",
    focus: "Fundamentos e aprendizagem",
    priorities: ["dicionario", "ia"],
  },
  residente: {
    greeting: "Bem-vindo, residente.",
    description: "Amplie seu repertório com discussões educacionais e casos simulados. O foco do seu ambiente é conectar conhecimento e raciocínio clínico.",
    focus: "Raciocínio clínico e casos simulados",
    priorities: ["casos", "ia"],
  },
  medico: {
    greeting: "Bem-vindo, Médico Pro.",
    description: "Um espaço para atualização e revisão crítica. Seu ambiente prioriza farmacologia e pesquisa, mantendo o julgamento profissional em primeiro lugar.",
    focus: "Atualização e revisão de evidências",
    priorities: ["farmaco", "pesquisa"],
  },
  pesquisador: {
    greeting: "Bem-vindo, pesquisador.",
    description: "Boas perguntas abrem caminhos. Seu ambiente destaca metodologia, leitura crítica e discussão educacional para apoiar a investigação científica.",
    focus: "Metodologia e leitura crítica",
    priorities: ["pesquisa", "ia"],
  },
};

function MedicineDashboard() {
  const profile = useMedicineProfile();
  const content = profileContent[profile];
  const orderedTools = [...tools].sort((a, b) => Number(content.priorities.includes(b.id)) - Number(content.priorities.includes(a.id)));

  return (
    <>
      <section className="medicine-welcome" aria-labelledby="medicine-welcome-title">
        <p className="medicine-kicker">SEU AMBIENTE DE FORMAÇÃO MÉDICA</p>
        <div aria-live="polite" aria-atomic="true">
          <h1 id="medicine-welcome-title">{content.greeting}</h1>
          <p className="medicine-description">{content.description}</p>
        </div>
      </section>

      <section aria-labelledby="medicine-tools-title">
        <div className="medicine-section-heading">
          <h2 id="medicine-tools-title">Ferramentas previstas</h2>
          <p>{content.focus}</p>
        </div>
        <div className="medicine-tools">
          {orderedTools.map(({ id, name, icon: Icon, description }) => {
            const priority = content.priorities.includes(id);
            return (
              <article className="medicine-tool" key={id} data-priority={priority}>
                <div className="medicine-tool-top">
                  <Icon size={25} strokeWidth={1.5} aria-hidden="true" />
                  <span className="medicine-soon">Em breve</span>
                </div>
                <h3>{name}</h3>
                <p>{description}</p>
                {priority && <span className="medicine-priority">Destaque para seu perfil</span>}
              </article>
            );
          })}
        </div>
      </section>

      <section className="medicine-offer" aria-labelledby="medicine-offer-title">
        <div>
          <span className="medicine-offer-label">Oferta de lançamento planejada</span>
          <h2 id="medicine-offer-title">Chequetto Medicina Pro</h2>
          <div className="medicine-price">R$ 59,90<span> /mês</span></div>
          <p>Assinatura única prevista para o lançamento. A contratação e os pagamentos ainda não estão disponíveis.</p>
        </div>
        <div className="medicine-demo">
          <span className="medicine-offer-label">Conheça antes de assinar</span>
          <h3>Demonstração gratuita planejada</h3>
          <p>A modalidade gratuita de demonstração será disponibilizada em uma próxima etapa. As ferramentas apresentadas ainda não estão ativas.</p>
        </div>
      </section>
    </>
  );
}