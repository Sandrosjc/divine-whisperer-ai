import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronDown, Mail } from "lucide-react";

const ARTICLE = {
  title: "Sandro Chequetto: aos 62 anos, escritor brasileiro criou a Chequetto AI",
  description: "Conheça Sandro Chequetto, escritor brasileiro e criador da Chequetto AI. Uma história de aprendizado, programação, tecnologia e visão empreendedora.",
  category: "Nossa história",
  readingTime: "9 min de leitura",
  paragraphs: [
    "Há sonhos que não obedecem ao calendário. Eles permanecem vivos enquanto existe curiosidade, vontade de aprender e disposição para transformar uma ideia em realidade. A história de Sandro Chequetto com a tecnologia é um exemplo dessa escolha: em vez de considerar que já era tarde para começar uma nova etapa, ele decidiu estudar, enfrentar desafios e construir.",
    "Sandro Chequetto nasceu em 18 de fevereiro de 1964. Escritor brasileiro e autor de e-books em português, inglês e alemão, ele construiu uma relação com as palavras e com a comunicação. Mais tarde, essa experiência encontrou um novo campo de expressão: a programação e o desenvolvimento de uma plataforma própria de inteligência artificial, a Chequetto AI.",
    "Não se trata de uma história sobre um caminho fácil ou sobre resultados instantâneos. Aprender uma área nova exige tempo, prática, pesquisa, erros, correções e persistência. A decisão de estudar programação profundamente depois dos 60 anos significou entrar em um universo de conceitos, ferramentas e tecnologias que precisavam ser compreendidos e conectados.",
    "## A coragem de continuar aprendendo",
    "Existe uma ideia equivocada de que a inovação pertence apenas aos mais jovens ou de que existe uma idade limite para aprender algo complexo. A realidade é mais ampla. A experiência acumulada ao longo da vida pode ajudar a formular perguntas melhores, reconhecer necessidades e compreender o valor de uma solução. Ao mesmo tempo, estudar uma nova disciplina exige humildade para começar, fazer perguntas e avançar um passo de cada vez.",
    "Para Sandro, iniciar essa jornada significou dedicar atenção a uma área que exige raciocínio lógico, organização e atualização constante. Programar não é apenas escrever linhas de código. É compreender um problema, dividir esse problema em partes menores, escolher ferramentas adequadas, testar hipóteses e verificar se o resultado realmente funciona.",
    "Esse processo também exige paciência. Uma tela pode parecer pronta e ainda esconder um erro. Uma integração pode funcionar em um cenário e falhar em outro. Uma funcionalidade pode estar visualmente presente, mas ainda depender de configuração, segurança e testes para ser considerada concluída. Aprender a respeitar essas etapas faz parte de construir tecnologia com responsabilidade.",
    "A experiência de escrever também oferece aprendizados importantes. Um texto precisa de propósito, clareza, estrutura e revisão. Um produto digital precisa de objetivos, arquitetura, experiência de uso e aperfeiçoamento. Nos dois casos, uma ideia só ganha valor quando consegue chegar a outra pessoa de maneira compreensível e útil.",
    "## Da escrita à inteligência artificial",
    "A trajetória de Sandro como escritor ajudou a aproximá-lo da comunicação, da organização de ideias e da busca por diferentes formas de apresentar conhecimento. Seus e-books em português, inglês e alemão fazem parte desse percurso. A programação abriu uma possibilidade diferente: transformar uma visão em uma plataforma que outras pessoas pudessem conhecer e utilizar.",
    "A Chequetto AI nasceu dessa vontade de construir. Em vez de limitar-se a utilizar ferramentas prontas, Sandro decidiu estudar os elementos necessários para desenvolver seu próprio projeto. Isso envolve compreender como as partes de um sistema se comunicam, como organizar informações, como estruturar uma interface e como oferecer uma experiência que faça sentido para quem chega à plataforma.",
    "Criar uma inteligência artificial não significa criar do zero todos os modelos matemáticos ou toda a infraestrutura que existe por trás desse campo. Projetos modernos podem integrar serviços, modelos e ferramentas desenvolvidos por diferentes empresas e comunidades. O trabalho de quem constrói uma plataforma está também em selecionar, conectar, configurar e orientar esses recursos para atender a uma proposta específica.",
    "Essa distinção é importante porque tecnologia séria precisa de transparência. A Chequetto AI é um projeto em evolução. Sua proposta é reunir recursos de inteligência artificial em uma experiência brasileira, acolhedora e prática, enquanto suas funcionalidades são desenvolvidas, avaliadas e aprimoradas. O compromisso é comunicar com clareza o que está disponível, o que está em desenvolvimento e o que depende de integrações ou avaliações adicionais.",
    "## Uma inteligência artificial próxima das pessoas",
    "A tecnologia ganha significado quando ajuda alguém a realizar uma tarefa, compreender um assunto ou organizar uma ideia. Uma ferramenta pode apoiar um estudante na revisão de um conteúdo, ajudar um profissional a estruturar uma proposta, colaborar com uma família na organização de uma rotina ou oferecer a um empreendedor um ponto de partida para pensar em melhorias.",
    "Por isso, a proposta da Chequetto AI é aproximar a inteligência artificial de diferentes necessidades. A experiência deve ser clara para quem não trabalha com tecnologia e flexível para quem deseja explorar possibilidades mais avançadas. Uma conversa pode começar com uma pergunta simples e evoluir para uma tarefa de escrita, planejamento, estudo ou organização.",
    "Isso não significa que uma IA substitua o julgamento humano ou que todas as respostas devam ser aceitas sem conferência. Em assuntos importantes, o usuário deve verificar informações, considerar o contexto e recorrer a profissionais qualificados quando necessário. A inteligência artificial pode apoiar o pensamento e o trabalho, mas a decisão final continua sendo humana.",
    "Uma plataforma acolhedora também precisa respeitar o ritmo de cada pessoa. Nem todo mundo conhece termos técnicos, sabe escrever comandos elaborados ou entende de imediato todas as possibilidades de uma ferramenta. Uma boa experiência deve orientar sem constranger, explicar sem complicar e ajudar a pessoa a avançar a partir do que ela já sabe.",
    "## Um projeto brasileiro que continua evoluindo",
    "A Chequetto AI é uma iniciativa brasileira com ambição de dialogar com pessoas de diferentes perfis e, gradualmente, ampliar suas possibilidades. A relação de Sandro com e-books em três idiomas acompanha essa abertura à comunicação com públicos diversos. A identidade do projeto, porém, começa pelo compromisso de oferecer uma experiência próxima, compreensível e útil.",
    "Desenvolver uma plataforma é um trabalho contínuo. É preciso ouvir usuários, identificar dificuldades, corrigir falhas, melhorar a navegação, avaliar integrações e cuidar da segurança das informações. Nem toda ideia deve virar imediatamente uma funcionalidade. Cada melhoria precisa ser examinada para entender se é viável, se resolve uma necessidade real e se pode ser oferecida de forma confiável.",
    "Esse cuidado vale especialmente para soluções empresariais. Uma empresa pode procurar apoio para atendimento, organização de processos, comunicação com clientes, automações ou integração de sistemas. Mas cada negócio possui ferramentas, regras, orçamento e prioridades diferentes. Antes de recomendar uma solução, é necessário compreender o cenário e estudar o que pode ser feito.",
    "Por esse motivo, qualquer proposta personalizada deve começar com uma conversa e um diagnóstico. Depois de entender a necessidade, é possível avaliar a viabilidade técnica, definir um escopo, identificar integrações necessárias e apresentar uma proposta. Preços, prazos e resultados dependem dessa análise e não devem ser prometidos antecipadamente.",
    "## Aprender também é aceitar os desafios",
    "Quem acompanha a criação de um projeto digital vê a parte visível: uma página, um botão, uma conversa ou uma funcionalidade. Por trás disso existem decisões que nem sempre aparecem na tela. É necessário organizar dados, proteger acessos, lidar com falhas de conexão, testar diferentes situações e garantir que as informações sejam tratadas com cuidado.",
    "Para quem está aprendendo, cada desafio se transforma em uma oportunidade de aprofundar o conhecimento. Uma falha pode indicar que uma configuração precisa ser revista. Uma dúvida pode levar ao estudo de uma tecnologia. Uma sugestão de usuário pode revelar que determinada etapa da experiência precisa ser simplificada.",
    "Essa postura de aprendizado contínuo é parte central da história de Sandro. A idade não elimina as dificuldades de uma área nova, mas também não deve ser tratada como uma barreira automática. O que faz diferença é a disposição de estudar, praticar, reconhecer limites e persistir sem confundir entusiasmo com garantia de sucesso.",
    "Também é importante reconhecer que um projeto não pertence apenas a quem o iniciou. Quando uma plataforma passa a ser utilizada por outras pessoas, as experiências, dúvidas e sugestões dos usuários ajudam a orientar sua evolução. O diálogo com quem utiliza o serviço é uma parte valiosa do desenvolvimento.",
    "## A participação dos usuários ajuda a construir o futuro",
    "Uma iniciativa independente precisa encontrar pessoas interessadas em conhecer seu trabalho. Visitantes, usuários, assinantes e parceiros podem contribuir de maneiras diferentes: experimentando os recursos disponíveis, enviando sugestões, apontando dificuldades ou escolhendo um plano que corresponda às suas necessidades.",
    "Sandro deseja que a Chequetto AI cresça e tenha condições de continuar evoluindo. As assinaturas são uma das formas de apoiar a sustentabilidade do serviço, mas a decisão deve ser consciente. Antes de contratar, cada pessoa deve conhecer os recursos, os limites, os preços e as condições do plano. Se a plataforma oferecer valor real para sua rotina, tornar-se assinante será uma maneira concreta de apoiar o projeto.",
    "Não é necessário conhecer programação para fazer parte dessa jornada. Basta ter curiosidade, uma necessidade que queira resolver ou vontade de descobrir como a inteligência artificial pode apoiar suas atividades. A experiência de cada usuário ajuda a revelar o que funciona bem e o que ainda precisa melhorar.",
    "## Conheça a Chequetto AI e encontre seu caminho",
    "Quem deseja começar pode visitar a Chequetto AI, conhecer a experiência disponível e consultar os planos. Há propostas pensadas para diferentes perfis, e a escolha deve considerar o que cada pessoa realmente precisa. Se houver dúvida sobre qual modalidade faz sentido, é possível conversar para entender as opções e avaliar uma personalização.",
    "Profissionais e empresas que desejam estudar uma solução específica podem explicar seu contexto pelo WhatsApp comercial. O primeiro contato serve para compreender o desafio; depois, se houver aderência, podem ser combinados o estudo das necessidades e uma reunião. A personalização depende de avaliação técnica, escopo e orçamento.",
    "## Uma história que continua sendo escrita",
    "Aos 62 anos, Sandro Chequetto segue construindo um novo capítulo de sua trajetória. Nascido em 18 de fevereiro de 1964, escritor brasileiro e criador da Chequetto AI, ele escolheu aprofundar seus estudos em programação e transformar uma ideia em um projeto de tecnologia.",
    "Essa história não precisa ser apresentada como uma fórmula de sucesso nem como uma promessa de que qualquer caminho será simples. Seu valor está na decisão de continuar aprendendo, na coragem de começar uma nova etapa e no trabalho necessário para transformar conhecimento em algo que possa ser compartilhado.",
    "A Chequetto AI ainda tem caminhos a percorrer. Seu futuro dependerá de desenvolvimento responsável, melhorias constantes e da participação das pessoas que encontrarem utilidade na proposta. A cada etapa, o objetivo é aproximar tecnologia e vida cotidiana sem perder de vista a clareza, a confiança e o respeito por quem utiliza a plataforma.",
    "Se esta história despertou sua curiosidade, conheça a Chequetto AI. Explore a experiência, consulte os planos e descubra se algum deles combina com o que você procura. Se representa uma empresa e deseja estudar uma solução personalizada, converse com Sandro. E, se encontrar valor no projeto, considere tornar-se assinante e participar de seu crescimento.",
    "Porque aprender não precisa ter prazo de validade. E uma ideia pode ganhar novos caminhos quando alguém decide não desistir de construí-la.",
  ],
};

const WHATSAPP_GENERAL = "https://wa.me/5528999038527?text=Ol%C3%A1%2C%20Sandro!%20Conheci%20a%20hist%C3%B3ria%20da%20Chequetto%20AI%20e%20quero%20conhecer%20os%20planos%20e%20as%20possibilidades%20de%20personaliza%C3%A7%C3%A3o.";
const WHATSAPP_BUSINESS = "https://wa.me/5528999038527?text=Ol%C3%A1%2C%20Sandro!%20Tenho%20uma%20empresa%20e%20gostaria%20de%20estudar%20uma%20solu%C3%A7%C3%A3o%20personalizada%20com%20a%20Chequetto%20AI.%20Podemos%20conversar%20sobre%20minhas%20necessidades%20e%20agendar%20uma%20reuni%C3%A3o%3F";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Sandro Chequetto: escritor brasileiro criou a Chequetto AI aos 62 anos" },
      { name: "description", content: ARTICLE.description },
      { name: "keywords", content: "Sandro Chequetto, Chequetto AI, inteligência artificial brasileira, programação, inteligência artificial brasileira e empreendedorismo, IA para empresas, planos personalizados de IA" },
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
        keywords: ["Sandro Chequetto", "Chequetto AI", "inteligência artificial brasileira", "programação, inteligência artificial brasileira e empreendedorismo", "IA para empresas"],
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
          <section aria-label="Compartilhe este artigo" className="mt-7 border-t border-border pt-5">
            <div className="mb-3">
              <h3 className="text-sm font-bold tracking-wide text-foreground">Compartilhe esta história</h3>
              <p className="mt-1 text-xs text-muted-foreground">Envie para suas redes favoritas. Em Instagram, TikTok, YouTube e Kwai, o link será copiado para você publicar.</p>
            </div>
            <div className="flex flex-nowrap items-center gap-2.5 overflow-x-auto pb-3">
              <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent("https://www.chequetto.online/blog")}`} target="_blank" rel="noreferrer" aria-label="Compartilhar no Facebook" title="Facebook" className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-[#1877F2] px-3.5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.55c0-.93.26-1.56 1.6-1.56h1.7V3.12c-.3-.04-1.34-.12-2.55-.12-2.52 0-4.25 1.54-4.25 4.37V9.6H7.2v3.2H10V21h3.5Z"/></svg> Facebook
              </a>
              <button type="button" onClick={() => { void navigator.clipboard?.writeText("https://www.chequetto.online/blog"); window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer"); }} aria-label="Copiar link e abrir Instagram" title="Instagram: copiar link e abrir" className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-gradient-to-br from-[#833AB4] via-[#E1306C] to-[#FCAF45] px-3.5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg> Instagram
              </button>
              <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent("https://www.chequetto.online/blog")}`} target="_blank" rel="noreferrer" aria-label="Compartilhar no LinkedIn" title="LinkedIn" className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-[#0A66C2] px-3.5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M5.2 3.5a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4ZM3.4 9.5h3.6V21H3.4V9.5Zm5.8 0h3.45v1.57h.05c.48-.91 1.66-1.87 3.42-1.87 3.66 0 4.34 2.41 4.34 5.55V21h-3.6v-5.54c0-1.32-.02-3.02-1.84-3.02-1.84 0-2.12 1.44-2.12 2.92V21H9.2V9.5Z"/></svg> LinkedIn
              </a>
              <a href={`https://wa.me/?text=${encodeURIComponent(ARTICLE.title + " — https://www.chequetto.online/blog")}`} target="_blank" rel="noreferrer" aria-label="Compartilhar no WhatsApp" title="WhatsApp" className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-[#25D366] px-3.5 py-3 text-sm font-bold text-[#073B20] shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.08 0C5.5 0 .15 5.35.15 11.93c0 2.1.55 4.15 1.6 5.96L.05 24l6.27-1.64a11.9 11.9 0 0 0 5.75 1.47h.01c6.58 0 11.93-5.35 11.93-11.93 0-3.19-1.24-6.19-3.49-8.42ZM12.08 21.8a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.72.97.99-3.63-.23-.37a9.86 9.86 0 1 1 8.37 4.62Zm5.42-7.39c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.27.5 1.7.64.72.23 1.37.2 1.88.12.58-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z"/></svg> WhatsApp
              </a>
              <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(ARTICLE.title)}&url=${encodeURIComponent("https://www.chequetto.online/blog")}`} target="_blank" rel="noreferrer" aria-label="Compartilhar no X" title="X" className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-black px-3.5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M18.9 2H22l-6.78 7.75L23.2 22h-6.25l-4.9-7.43L5.55 22H2.4l7.25-8.3L1.9 2h6.4l4.43 6.77L18.9 2Zm-1.1 18h1.73L7.36 3.9H5.5L17.8 20Z"/></svg> X
              </a>
              <a href={`https://t.me/share/url?url=${encodeURIComponent("https://www.chequetto.online/blog")}&text=${encodeURIComponent(ARTICLE.title)}`} target="_blank" rel="noreferrer" aria-label="Compartilhar no Telegram" title="Telegram" className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-[#229ED9] px-3.5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="m21.7 3.2-3.1 17.1c-.2 1.2-.9 1.5-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L6 14l-4.9-1.5c-1.1-.3-1.1-1.1.2-1.6L20.4 3c.9-.3 1.6.2 1.3 1.2Z"/></svg> Telegram
              </a>
              <a href={`https://pinterest.com/pin/create/button/?url=${encodeURIComponent("https://www.chequetto.online/blog")}&description=${encodeURIComponent(ARTICLE.title)}`} target="_blank" rel="noreferrer" aria-label="Compartilhar no Pinterest" title="Pinterest" className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-[#E60023] px-3.5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M12 1.5a10.5 10.5 0 0 0-3.82 20.28c-.02-.77 0-1.7.19-2.54l1.38-5.84s-.35-.7-.35-1.74c0-1.63.95-2.85 2.14-2.85 1.01 0 1.5.76 1.5 1.67 0 1.02-.65 2.54-.99 3.95-.28 1.18.59 2.14 1.75 2.14 2.1 0 3.72-2.22 3.72-5.42 0-2.83-2.03-4.81-4.93-4.81-3.36 0-5.33 2.52-5.33 5.13 0 1.02.39 2.11.88 2.7.1.12.11.23.08.36l-.33 1.34c-.05.22-.17.27-.4.16-1.48-.69-2.4-2.85-2.4-4.59 0-3.74 2.72-7.18 7.85-7.18 4.12 0 7.32 2.94 7.32 6.87 0 4.1-2.58 7.4-6.16 7.4-1.2 0-2.33-.63-2.72-1.38l-.74 2.81c-.27 1.03-.99 2.32-1.47 3.1A10.5 10.5 0 1 0 12 1.5Z"/></svg> Pinterest
              </a>
              <button type="button" onClick={() => { void navigator.clipboard?.writeText("https://www.chequetto.online/blog"); window.open("https://www.tiktok.com/", "_blank", "noopener,noreferrer"); }} aria-label="Copiar link e abrir TikTok" title="TikTok: copiar link e abrir" className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-black px-3.5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M19.6 6.2a5.8 5.8 0 0 1-3.4-1.1V15a6.2 6.2 0 1 1-6.2-6.2c.4 0 .8 0 1.2.1v3.4a2.9 2.9 0 1 0 2.1 2.8V1h3.5c.2 2 1.4 3.7 3.2 4.4v.8h-.4Z"/></svg> TikTok
              </button>
              <button type="button" onClick={() => { void navigator.clipboard?.writeText("https://www.chequetto.online/blog"); window.open("https://www.youtube.com/", "_blank", "noopener,noreferrer"); }} aria-label="Copiar link e abrir YouTube" title="YouTube: copiar link e abrir" className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-[#FF0033] px-3.5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg> YouTube
              </button>
              <button type="button" onClick={() => { void navigator.clipboard?.writeText("https://www.chequetto.online/blog"); window.open("https://www.kwai.com/", "_blank", "noopener,noreferrer"); }} aria-label="Copiar link e abrir Kwai" title="Kwai: copiar link e abrir" className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-[#FF6A00] px-3.5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h7a5 5 0 0 1 0 10H4V7Z"/><path d="m14 7 6-3M14 17l6 3"/></svg> Kwai
              </button>
              <a href={`mailto:?subject=${encodeURIComponent(ARTICLE.title)}&body=${encodeURIComponent("Leia este artigo da Chequetto AI: https://www.chequetto.online/blog")}`} aria-label="Compartilhar por e-mail" title="E-mail" className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-[#596579] px-3.5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
                <Mail size={20} strokeWidth={2.5} /> E-mail
              </a>
            </div>
          </section>
        </article>
        <div className="mt-9 flex flex-wrap gap-3"><Link to="/faq" className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-semibold transition hover:border-gold/50 hover:text-gold">FAQ / Dúvidas</Link></div>
        <p className="mt-12 text-center text-xs text-muted-foreground">Chequetto AI · Conhecimento que vira ação.</p>
      </div>
    </main>
  );
}
