import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronDown, Share2 } from "lucide-react";

const ARTICLES = [
  {
    title: "Como a Inteligência Artificial pode reduzir até 70% dos custos na sua microempresa",
    category: "Negócios",
    readingTime: "4 min de leitura",
    paragraphs: [
      "Uma microempresa não precisa começar com grandes investimentos para aproveitar a inteligência artificial. O primeiro passo é identificar tarefas repetitivas que consomem tempo: responder dúvidas frequentes, preparar textos comerciais, organizar informações e criar documentos.",
      "Com modelos de resposta, rascunhos de propostas e listas de processos, a equipe pode ganhar agilidade e dedicar mais atenção ao cliente. O resultado financeiro depende do ponto de partida, do volume de tarefas e da qualidade da implementação.",
      "A ideia de economizar até 70% deve ser tratada como uma meta possível em atividades muito específicas, nunca como promessa. Meça o tempo e o custo antes e depois de cada melhoria e mantenha uma pessoa responsável por revisar decisões importantes.",
    ],
  },
  {
    title: "IA para estudantes: como memorizar matérias e passar em provas sem estresse",
    category: "Estudos",
    readingTime: "3 min de leitura",
    paragraphs: [
      "Estudar com inteligência artificial pode ser mais produtivo quando você deixa de apenas pedir resumos e passa a praticar. Peça explicações em linguagem simples, exemplos e perguntas sobre o conteúdo que está aprendendo.",
      "Uma técnica útil é a recuperação ativa: feche o material, responda a perguntas sem consultar e depois confira o que errou. A IA pode criar pequenos simulados, flashcards e revisões espaçadas para ajudar a organizar esse processo.",
      "Use a ferramenta como tutora de apoio, não como substituta do estudo. Confira informações importantes no material da disciplina e respeite as regras da sua escola ou instituição.",
    ],
  },
  {
    title: "Profissionais liberais: como produzir em 2 horas o trabalho de um dia inteiro",
    category: "Produtividade",
    readingTime: "4 min de leitura",
    paragraphs: [
      "O ganho de produtividade começa ao separar o trabalho especializado das tarefas administrativas. Preparar mensagens, estruturar propostas, resumir anotações e organizar checklists são atividades em que a IA pode acelerar o primeiro rascunho.",
      "Crie instruções reutilizáveis com seu tom de voz, público, serviço e formato preferido. Depois, revise cada resultado para garantir precisão, personalidade e adequação ao cliente.",
      "Duas horas podem render muito mais quando existe um processo claro, mas não há uma fórmula que transforme qualquer jornada inteira em duas horas. Teste uma tarefa por vez e acompanhe a qualidade junto com o tempo economizado.",
    ],
  },
  {
    title: "A essência do Chequetto: a sabedoria de um escritor de 62 anos guiando a tecnologia",
    category: "Nossa história",
    readingTime: "3 min de leitura",
    paragraphs: [
      "O Chequetto nasceu da ideia de aproximar a tecnologia das pessoas. A proposta é oferecer uma experiência acolhedora, com explicações claras e apoio prático para quem quer aprender, organizar a rotina ou desenvolver um negócio.",
      "Sandro Chequetto, escritor de Cachoeiro de Itapemirim, acredita que inovação também precisa de linguagem humana: ouvir a necessidade, respeitar o contexto e transformar uma boa ideia em passos possíveis.",
      "A tecnologia é o instrumento. O propósito é ajudar pessoas a explorar conhecimento, criatividade e produtividade com responsabilidade.",
    ],
  },
];

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Blog Chequetto AI | Inteligência Artificial, Negócios e Produtividade" },
      { name: "description", content: "Artigos práticos sobre como usar inteligência artificial para economizar tempo, reduzir custos na empresa e acelerar estudos." },
      { property: "og:title", content: "Blog Chequetto AI | Inteligência Artificial, Negócios e Produtividade" },
      { property: "og:description", content: "Conteúdo prático sobre inteligência artificial, negócios, estudos e produtividade." },
      { property: "og:url", content: "https://www.chequetto.online/blog" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/blog" }],
  }),
  component: BlogPage,
});

function BlogPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-gold transition hover:underline"><ArrowLeft size={16} /> Voltar para a Home / Chat</Link>
        <header className="mb-9 mt-9">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-gold"><BookOpen size={15} /> Ideias que movimentam</div>
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Blog Chequetto AI</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">Leituras rápidas e práticas para aplicar inteligência artificial nos negócios, nos estudos e na rotina profissional.</p>
        </header>
        <section className="space-y-4" aria-label="Artigos do blog">
          {ARTICLES.map((article, index) => (
            <article key={article.title} className="rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:border-gold/40 sm:p-6">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-gold"><span>{article.category}</span><span className="text-muted-foreground">·</span><span className="text-muted-foreground">{article.readingTime}</span></div>
              <h2 className="mt-3 text-xl font-semibold leading-snug">{article.title}</h2>
              <details className="group mt-4">
                <summary className="inline-flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-gold hover:underline marker:hidden">Ler artigo <ChevronDown size={16} className="transition group-open:rotate-180" /></summary>
                <div className="mt-4 space-y-4 border-t border-border pt-4 text-sm leading-7 text-muted-foreground">
                  {article.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  <a href={`https://wa.me/?text=${encodeURIComponent(`${article.title} — https://www.chequetto.online/blog`)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-gold/40 px-4 py-2 text-xs font-semibold text-gold transition hover:bg-gold/10"><Share2 size={14} /> Compartilhar no WhatsApp</a>
                </div>
              </details>
              <p className="mt-3 text-right text-[10px] text-muted-foreground">Artigo {index + 1} · Chequetto AI</p>
            </article>
          ))}
        </section>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link to="/plans" className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-bold text-background transition hover:opacity-90">Conhecer nossos planos <ArrowUpRight size={16} /></Link>
          <Link to="/faq" className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-semibold transition hover:border-gold/50 hover:text-gold">FAQ / Dúvidas</Link>
        </div>
        <p className="mt-12 text-center text-xs text-muted-foreground">Chequetto AI · Conhecimento que vira ação.</p>
      </div>
    </main>
  );
}
