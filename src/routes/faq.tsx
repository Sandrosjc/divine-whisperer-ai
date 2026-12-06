import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, ChevronDown, Heart, Sparkles } from "lucide-react";

const FAQ_ITEMS = [
  {
    question: "O que é o Chequetto AI e quem o criou?",
    answer: "O Chequetto AI é uma inteligência artificial brasileira, criada para aproximar a tecnologia das pessoas com acolhimento, sabedoria e simplicidade. Seu idealizador é Sandro Chequetto, brasileiro, escritor de 63 anos, natural de Cachoeiro de Itapemirim, no Espírito Santo. A partir de sua experiência com a vida, a escrita e o valor das palavras, Sandro sonhou com uma tecnologia que não fosse apenas rápida, mas também humana na maneira de acolher, orientar e despertar possibilidades. O Chequetto nasceu desse propósito: transformar conhecimento em ajuda prática e fazer da inovação uma companhia para pessoas, famílias, estudantes e empreendedores.",
  },
  {
    question: "O Chequetto AI é gratuito?",
    answer: "Sim. Você pode começar gratuitamente, conversar com o Chequetto e conhecer as possibilidades da plataforma pelo plano Grátis, respeitando os limites e recursos disponíveis nessa modalidade. Acreditamos que o conhecimento deve abrir portas; por isso, queremos que todos tenham a oportunidade de experimentar a inteligência artificial e descobrir como ela pode ajudar no dia a dia. Se precisar de mais recursos, poderá conhecer os outros planos, sem obrigação de contratar.",
  },
  {
    question: "Como o Chequetto ajuda micro e médias empresas a reduzirem custos?",
    answer: "O Chequetto pode apoiar pequenos e médios negócios em tarefas que consomem tempo e energia: preparar respostas para clientes, criar textos comerciais, organizar informações, estruturar documentos, padronizar etapas de atendimento e desenvolver ideias para melhorar processos. Assim, a equipe pode dedicar mais atenção ao que realmente importa: atender bem e fazer o negócio crescer. Cada empresa tem uma realidade diferente; os resultados dependem das tarefas escolhidas, da revisão humana e da forma de implementação. Não prometemos uma porcentagem fixa de economia: ajudamos você a encontrar oportunidades reais de trabalhar melhor.",
  },
  {
    question: "Existem planos para estudantes e profissionais liberais?",
    answer: "Sim. O Chequetto oferece opções pensadas para diferentes jornadas. Estudantes podem usar a IA como apoio para compreender matérias, organizar cronogramas, criar exercícios, revisar conteúdos e preparar pesquisas. Profissionais liberais podem estruturar propostas, planejar tarefas, preparar comunicações e organizar ideias para atender seus clientes com mais agilidade. A inteligência artificial não substitui o esforço, o conhecimento nem a responsabilidade de cada pessoa: ela pode ser uma parceira para aprender, criar e evoluir.",
  },
  {
    question: "Minhas conversas e dados estão seguros?",
    answer: "O Chequetto utiliza recursos de conta e histórico para associar conversas ao perfil autenticado, conforme as funcionalidades disponíveis na plataforma e as políticas de privacidade aplicáveis. Recomendamos proteger sua senha e não compartilhar nas conversas informações como dados bancários, documentos pessoais, senhas ou outros dados altamente sensíveis. Nosso compromisso é tratar a experiência com respeito e responsabilidade, explicando com clareza como os recursos funcionam e quais cuidados ajudam a proteger sua privacidade.",
  },
];

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "Perguntas Frequentes (FAQ) & Ajuda | Chequetto AI" },
      { name: "description", content: "Tire suas dúvidas sobre o Chequetto AI: planos para empresas e estudantes, gratuidade, redução de custos com inteligência artificial e privacidade." },
      { property: "og:title", content: "Perguntas Frequentes (FAQ) & Ajuda | Chequetto AI" },
      { property: "og:description", content: "Conheça a história do Chequetto AI e encontre respostas sobre planos, estudos, negócios e privacidade." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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
    <main className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-gold transition hover:underline">
          <ArrowLeft size={16} /> Voltar para a Home / Chat
        </Link>

        <header className="relative mb-9 mt-9 overflow-hidden rounded-3xl border border-gold/25 bg-card px-6 py-8 shadow-sm sm:px-9 sm:py-10">
          <div className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full border border-gold/15" />
          <div className="pointer-events-none absolute -right-3 -top-5 h-28 w-28 rounded-full border border-gold/20" />
          <div className="relative">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-gold">
              <Sparkles size={15} /> Chequetto AI · Central de ajuda
            </div>
            <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Perguntas frequentes</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
              Toda boa jornada começa com uma pergunta. Aqui você encontra respostas para conhecer melhor o Chequetto, sua história e as maneiras de transformar conhecimento em novas possibilidades.
            </p>
            <div className="mt-6 flex items-center gap-2 text-xs font-medium text-gold">
              <Heart size={14} /> Tecnologia com propósito, conhecimento com acolhimento.
            </div>
          </div>
        </header>

        <section className="space-y-4" aria-label="Perguntas e respostas">
          {FAQ_ITEMS.map((item, index) => (
            <details key={item.question} className="group rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:border-gold/40 open:border-gold/50 sm:p-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left font-semibold marker:hidden">
                <span className="flex items-start gap-3">
                  <span className="pt-0.5 text-xs font-bold text-gold">{String(index + 1).padStart(2, "0")}</span>
                  <span>{item.question}</span>
                </span>
                <ChevronDown size={18} className="shrink-0 text-gold transition group-open:rotate-180" />
              </summary>
              <p className="mt-4 border-t border-border pt-4 text-sm leading-7 text-muted-foreground">{item.answer}</p>
            </details>
          ))}
        </section>

        <div className="mt-9 flex flex-wrap gap-3">
          <Link to="/plans" className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-bold text-background transition hover:opacity-90">
            Conhecer nossos planos <ArrowUpRight size={16} />
          </Link>
          <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-semibold transition hover:border-gold/50 hover:text-gold">
            Voltar ao Chat
          </Link>
        </div>
        <nav className="mt-5 flex flex-wrap gap-4 text-sm"><Link to="/noticias" search={{ lang: "pt" }}>Jornal Chequetto</Link></nav>
        <p className="mt-12 text-center text-xs text-muted-foreground">Chequetto AI · Que a tecnologia seja uma ponte para novas possibilidades.</p>
      </div>
    </main>
  );
}
