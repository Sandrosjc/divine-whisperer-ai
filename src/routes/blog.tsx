import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronDown, MessageCircle, Share2 } from "lucide-react";

const ARTICLE = {
  title: "Depois dos 60 anos, Sandro Chequetto criou sua própria inteligência artificial",
  description: "Conheça Sandro Chequetto, escritor brasileiro e criador da Chequetto AI. Uma história de aprendizado, programação, tecnologia e visão empreendedora.",
  category: "Nossa história",
  readingTime: "7 min de leitura",
  paragraphs: [
    "Existe uma idade certa para começar de novo? Existe um momento em que devemos deixar nossos sonhos de lado porque o tempo passou? Sandro Chequetto decidiu responder a essas perguntas de uma maneira diferente: continuando a aprender, estudando e construindo.",
    "Escritor brasileiro e autor de e-books em português, inglês e alemão, Sandro iniciou um novo capítulo de sua trajetória quando decidiu, depois dos 60 anos, mergulhar profundamente no universo da programação. Seu objetivo era transformar uma ideia em realidade: construir sua própria inteligência artificial.",
    "Não era simplesmente aprender a utilizar uma inteligência artificial pronta. Era estudar ferramentas, compreender sistemas, conhecer tecnologias e trabalhar para transformar uma ideia em um produto. Foi dessa decisão que nasceu a Chequetto AI.",
    "## Uma decisão que abriu um novo caminho",
    "Muitas pessoas chegam a determinada idade acreditando que já fizeram tudo o que poderiam fazer. Outras ainda carregam sonhos, projetos e ideias que esperam uma oportunidade para sair do papel. Sandro decidiu que não queria deixar a curiosidade de lado.",
    "O universo da programação abriu diante dele um novo território de conhecimento. Era necessário estudar, experimentar, compreender conceitos e descobrir como diferentes tecnologias poderiam trabalhar juntas. A experiência de vida e a vontade de criar passaram a caminhar juntas.",
    "A escrita, que já fazia parte de sua trajetória, encontrou uma nova companheira: a tecnologia. Escrever exige organizar pensamentos e comunicar ideias. Desenvolver uma plataforma também exige visão, planejamento e capacidade de transformar pensamentos em soluções.",
    "## Do escritor à criação da Chequetto AI",
    "Como escritor, Sandro conhece a importância de comunicar ideias. Como estudante de programação, começou a descobrir como transformar essas ideias em uma experiência tecnológica. A Chequetto AI nasceu dessa união entre comunicação, curiosidade e vontade de construir.",
    "A proposta da plataforma é aproximar a inteligência artificial das pessoas, oferecendo uma experiência acolhedora e prática para quem deseja aprender, criar, organizar tarefas, desenvolver conteúdos e explorar novas possibilidades.",
    "A tecnologia deve ser útil na vida real. Um estudante pode buscar apoio para compreender uma matéria e organizar os estudos. Um profissional pode estruturar documentos, propostas e projetos. Uma família pode organizar atividades e compromissos. Um empreendedor pode explorar ideias e estudar melhorias para seu negócio.",
    "## Uma plataforma para diferentes necessidades",
    "A Chequetto AI reúne propostas e modalidades para diferentes perfis, incluindo pessoas, estudantes, famílias, profissionais e empresas. A intenção é que cada usuário conheça a plataforma, identifique suas necessidades e avalie os recursos e planos disponíveis.",
    "Para empresas, existe uma oportunidade de conversar diretamente com Sandro sobre necessidades específicas. Cada negócio tem sua realidade: pode desejar estudar atendimento, organização de processos, apoio comercial, automações ou integrações. O primeiro passo é compreender o desafio; depois, avaliar viabilidade, escopo e possibilidades.",
    "Nenhuma solução personalizada deve ser prometida antes dessa avaliação. A proposta é ouvir, estudar e apresentar um caminho compatível com a necessidade e os recursos do projeto.",
    "## Uma visão brasileira com abertura para o mundo",
    "A Chequetto AI é um projeto brasileiro com visão de crescimento e diálogo com diferentes públicos. A experiência de Sandro como autor de e-books em português, inglês e alemão faz parte de sua relação com a comunicação em diferentes idiomas.",
    "Essa perspectiva inspira uma marca que deseja evoluir, ampliar suas possibilidades e aproximar pessoas por meio da tecnologia. O crescimento exige estudo, desenvolvimento, melhorias e atenção às necessidades de quem utiliza a plataforma.",
    "## A Chequetto precisa de pessoas para crescer",
    "Toda iniciativa precisa de pessoas que acreditem em sua proposta. Uma plataforma de tecnologia não cresce apenas porque alguém teve uma ideia: precisa de usuários, assinantes, sugestões e pessoas dispostas a experimentar o que está sendo construído.",
    "Sandro trabalha para desenvolver a Chequetto AI e levar o projeto cada vez mais longe. Conquistar assinantes é uma parte importante desse caminho. Cada assinatura ajuda a sustentar a continuidade do serviço e contribui para que o projeto possa evoluir.",
    "Este é um convite transparente: conheça a plataforma, experimente a experiência disponível e avalie se algum plano atende às suas necessidades. Se encontrar valor no serviço, tornar-se assinante é uma forma concreta de apoiar o crescimento dessa iniciativa brasileira.",
    "## Conheça os planos e escolha como começar",
    "Há opções para diferentes públicos e necessidades. Você pode começar conhecendo a plataforma e depois consultar os planos disponíveis. Leia os benefícios e as condições de cada modalidade antes de escolher.",
    "Se não souber qual opção combina com seu perfil, ou se deseja estudar uma configuração diferente, entre em contato. A personalização depende de avaliação das necessidades, da viabilidade, do escopo e do orçamento.",
    "## Sua empresa procura uma solução personalizada?",
    "Sandro recebe consultas de profissionais e empresas interessados em estudar possibilidades com inteligência artificial. Conte qual é o seu negócio, que processo deseja melhorar e qual resultado pretende alcançar. A partir dessas informações, será possível avaliar caminhos e, se fizer sentido, combinar uma reunião pelo WhatsApp.",
    "## Uma história que ainda está sendo escrita",
    "Talvez o maior significado da Chequetto AI não esteja somente nos computadores, nos sistemas ou nas ferramentas utilizadas para construí-la. Está também na decisão de continuar aprendendo.",
    "Depois dos 60 anos, Sandro decidiu estudar uma nova área, enfrentar desafios e transformar uma ideia em um projeto de tecnologia. A Chequetto AI representa esse novo capítulo: uma iniciativa brasileira que busca transformar conhecimento em tecnologia e tecnologia em possibilidades para outras pessoas.",
    "O futuro do projeto será construído com estudo, trabalho, melhorias e a participação de quem acredita nessa proposta. Se você também acredita que a inteligência artificial pode ser mais próxima, humana e útil, venha conhecer.",
    "Experimente. Conheça os planos. Converse com Sandro. E, se gostar da proposta, torne-se assinante e ajude a Chequetto AI a crescer.",
  ],
};

const WHATSAPP_GENERAL = "https://wa.me/5528999038527?text=Ol%C3%A1%2C%20Sandro!%20Conheci%20a%20hist%C3%B3ria%20da%20Chequetto%20AI%20e%20quero%20conhecer%20os%20planos%20e%20as%20possibilidades%20de%20personaliza%C3%A7%C3%A3o.";
const WHATSAPP_BUSINESS = "https://wa.me/5528999038527?text=Ol%C3%A1%2C%20Sandro!%20Tenho%20uma%20empresa%20e%20gostaria%20de%20estudar%20uma%20solu%C3%A7%C3%A3o%20personalizada%20com%20a%20Chequetto%20AI.%20Podemos%20conversar%20sobre%20minhas%20necessidades%20e%20agendar%20uma%20reuni%C3%A3o%3F";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Sandro Chequetto: escritor que criou a Chequetto AI depois dos 60 anos" },
      { name: "description", content: ARTICLE.description },
      { name: "keywords", content: "Sandro Chequetto, Chequetto AI, inteligência artificial brasileira, programação depois dos 60 anos, IA para empresas, planos personalizados de IA" },
      { property: "og:type", content: "article" },
      { property: "og:title", content: ARTICLE.title },
      { property: "og:description", content: ARTICLE.description },
      { property: "og:url", content: "https://www.chequetto.online/blog" },
      { property: "og:site_name", content: "Chequetto AI" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/blog" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: ARTICLE.title,
        description: ARTICLE.description,
        author: { "@type": "Person", name: "Sandro Chequetto" },
        publisher: { "@type": "Organization", name: "Chequetto AI", url: "https://www.chequetto.online" },
        mainEntityOfPage: "https://www.chequetto.online/blog",
        inLanguage: "pt-BR",
        articleSection: "Nossa história",
        keywords: ["Sandro Chequetto", "Chequetto AI", "inteligência artificial brasileira", "programação depois dos 60 anos", "IA para empresas"],
      }),
    }],
  }),
  component: BlogPage,
});

function BlogPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-gold transition hover:underline"><ArrowLeft size={16} /> Voltar para a Home / Chat</Link>
        <header className="mb-9 mt-9">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-gold"><BookOpen size={15} /> Histórias, ideias e tecnologia</div>
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Blog Chequetto AI</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">Conhecimento, inteligência artificial e histórias de quem transforma ideias em novos caminhos.</p>
        </header>
        <article className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-gold"><span>{ARTICLE.category}</span><span className="text-muted-foreground">·</span><span className="text-muted-foreground">{ARTICLE.readingTime}</span><span className="text-muted-foreground">·</span><span className="text-muted-foreground">Publicação de estreia</span></div>
          <h2 className="mt-3 text-2xl font-semibold leading-snug sm:text-3xl">{ARTICLE.title}</h2>
          <p className="mt-4 text-base leading-8 text-muted-foreground">{ARTICLE.description}</p>
          <details className="group mt-5" open>
            <summary className="inline-flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-gold hover:underline">Ler artigo completo <ChevronDown size={16} className="transition group-open:rotate-180" /></summary>
            <div className="mt-5 space-y-4 border-t border-border pt-5 text-sm leading-8 text-muted-foreground">
              {ARTICLE.paragraphs.map((paragraph, index) => paragraph.startsWith("## ")
                ? <h3 key={index} className="pt-3 text-xl font-semibold leading-snug text-foreground">{paragraph.slice(3)}</h3>
                : <p key={index}>{paragraph}</p>)}
            </div>
          </details>
          <div className="mt-7 grid gap-3 rounded-xl border border-gold/30 bg-background p-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><h3 className="text-lg font-semibold text-foreground">Faça parte dos próximos capítulos da Chequetto AI</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">Conheça a plataforma, veja os planos e descubra como a inteligência artificial pode apoiar suas necessidades.</p></div>
            <a href="https://www.chequetto.online" className="inline-flex items-center justify-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-bold text-background hover:opacity-90">Conhecer a Chequetto AI <ArrowUpRight size={16} /></a>
            <Link to="/plans" className="inline-flex items-center justify-center gap-2 rounded-full border border-gold/50 px-5 py-3 text-sm font-semibold text-foreground hover:bg-gold/10">Conhecer os planos <ArrowUpRight size={16} /></Link>
            <a href={WHATSAPP_GENERAL} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-semibold text-foreground hover:border-gold/50"><MessageCircle size={16} /> Conversar sobre planos</a>
            <a href={WHATSAPP_BUSINESS} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#187b45] px-5 py-3 text-sm font-bold text-white hover:opacity-90"><MessageCircle size={16} /> Personalizar para minha empresa</a>
            <p className="text-xs leading-5 text-muted-foreground sm:col-span-2">WhatsApp direto de Sandro Chequetto: +55 28 99903-8527. Solicitações personalizadas passam por avaliação de necessidades, viabilidade, escopo e orçamento. Reuniões podem ser combinadas pelo WhatsApp.</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={`https://wa.me/?text=${encodeURIComponent(ARTICLE.title + " — https://www.chequetto.online/blog")}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-gold/40 px-4 py-2 text-xs font-semibold text-gold hover:bg-gold/10"><Share2 size={14} /> Compartilhar no WhatsApp</a>
            <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent("https://www.chequetto.online/blog")}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold hover:border-gold/50">Compartilhar no LinkedIn</a>
          </div>
        </article>
        <div className="mt-9 flex flex-wrap gap-3"><Link to="/faq" className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-semibold transition hover:border-gold/50 hover:text-gold">FAQ / Dúvidas</Link></div>
        <p className="mt-12 text-center text-xs text-muted-foreground">Chequetto AI · Conhecimento que vira ação.</p>
      </div>
    </main>
  );
}
