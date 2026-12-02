import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, ChevronDown, Sparkles } from "lucide-react";

const FAQ_ITEMS = [
  { question: "O que é o Chequetto AI e quem o criou?", answer: "O Chequetto AI é uma inteligência artificial acolhedora, criada para ajudar pessoas, estudantes, profissionais e empresas com conhecimento, ideias e produtividade. Foi idealizado por Sandro Chequetto, escritor de 62 anos, de Cachoeiro de Itapemirim, Espírito Santo." },
  { question: "O Chequetto AI é gratuito?", answer: "Sim. Qualquer pessoa pode começar gratuitamente para conversar, conhecer a plataforma e testar os recursos disponíveis no plano Grátis. Alguns recursos e limites podem variar conforme o plano." },
  { question: "Como o Chequetto ajuda micro e médias empresas a reduzirem custos?", answer: "O Chequetto pode apoiar a automação e padronização do atendimento, a redação de mensagens e documentos, a organização de processos e a geração de ideias. O impacto financeiro depende da operação, das ferramentas adotadas e da implementação; não há percentual de economia garantido." },
  { question: "Existem planos para estudantes e profissionais liberais?", answer: "Sim. Há opções pensadas para apoiar estudantes em aprendizagem, pesquisas, exercícios e organização dos estudos, além de profissionais liberais que desejam melhorar a produtividade, organizar tarefas, preparar propostas e atender clientes." },
  { question: "Minhas conversas e dados estão seguros?", answer: "O Chequetto utiliza os recursos de conta e histórico disponíveis na plataforma para associar conversas ao perfil autenticado. O acesso e o tratamento dos dados dependem das configurações e políticas de privacidade aplicáveis. Evite compartilhar senhas, dados bancários ou informações altamente sensíveis nas conversas." },
];

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "Perguntas Frequentes (FAQ) & Ajuda | Chequetto AI" },
      { name: "description", content: "Tire suas dúvidas sobre o Chequetto AI: planos para empresas e estudantes, gratuidade, redução de custos com inteligência artificial e privacidade." },
      { property: "og:title", content: "Perguntas Frequentes (FAQ) & Ajuda | Chequetto AI" },
      { property: "og:description", content: "Respostas sobre o Chequetto AI, planos, estudos, negócios e privacidade." },
      { property: "og:url", content: "https://www.chequetto.online/faq" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/faq" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: FAQ_ITEMS.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      }),
    }],
  }),
  component: FAQPage,
});

function FAQPage() {
  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-12 text-zinc-100 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-amber-400 transition hover:text-amber-300">
          <ArrowLeft size={16} /> Voltar para a Home / Chat
        </Link>
        <header className="mb-8 mt-10">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-amber-400"><Sparkles size={15} /> Chequetto AI · Central de ajuda</div>
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Perguntas frequentes</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-400">Encontre respostas rápidas sobre a plataforma, os planos e as possibilidades da inteligência artificial no dia a dia.</p>
        </header>
        <section className="space-y-3" aria-label="Perguntas e respostas">
          {FAQ_ITEMS.map((item, index) => (
            <details key={item.question} className="group rounded-2xl border border-amber-400/20 bg-zinc-900/80 p-5 transition open:border-amber-400/50 open:bg-zinc-900">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left font-semibold text-zinc-100 marker:hidden">
                <span className="flex items-start gap-3"><span className="pt-0.5 text-xs font-bold text-amber-400">0{index + 1}</span>{item.question}</span>
                <ChevronDown size={18} className="shrink-0 text-amber-400 transition group-open:rotate-180" />
              </summary>
              <p className="mt-4 border-t border-zinc-700/70 pt-4 text-sm leading-7 text-zinc-300">{item.answer}</p>
            </details>
          ))}
        </section>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link to="/plans" className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-3 text-sm font-bold text-zinc-950 transition hover:bg-amber-300">Conhecer nossos planos <ArrowUpRight size={16} /></Link>
          <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:border-amber-400/60 hover:text-amber-300">Voltar ao Chat</Link>
        </div>
        <p className="mt-12 text-center text-xs text-zinc-500">Chequetto AI · Inteligência, conhecimento e praticidade.</p>
      </div>
    </main>
  );
}
