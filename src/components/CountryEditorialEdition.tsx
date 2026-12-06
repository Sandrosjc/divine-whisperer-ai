import { useEffect } from "react";
import type { NewsLang, NewsResult } from "@/lib/news.server";

type EditionId = "br" | "us" | "es" | "fr" | "de" | "it";

type BlogCopy = {
  country: string;
  language: string;
  title: string;
  description: string;
  articleTitle: string;
  lead: string;
  paragraphs: string[];
  cta: string;
  slogan: string;
  blogLabel: string;
  journalLabel: string;
  illustration: string;
  platformLine: string;
};

const BLOG: Record<EditionId, BlogCopy> = {
  br: {
    country: "Brasil", language: "pt-BR", title: "Blog Chequetto Brasil",
    description: "Ideias práticas sobre inteligência artificial, pequenos negócios, educação e produtividade no Brasil.",
    articleTitle: "IA útil no pequeno negócio: comece pelo problema, não pela ferramenta",
    lead: "Para um pequeno negócio brasileiro, inteligência artificial só faz sentido quando ajuda a resolver uma tarefa real. Antes de escolher uma ferramenta, vale observar onde o tempo da equipe é consumido e quais atividades poderiam ficar mais organizadas.",
    paragraphs: [
      "Um bom primeiro passo é mapear tarefas repetitivas: responder perguntas frequentes, organizar informações recebidas, preparar rascunhos de mensagens, resumir documentos ou estruturar uma lista de prioridades. A IA pode apoiar essas etapas, mas uma pessoa deve conferir informações, preços, prazos e compromissos antes de enviar qualquer resposta ao cliente.",
      "No atendimento, clareza vale mais do que automação a qualquer custo. Uma resposta precisa respeitar o jeito de falar da empresa, explicar quando não sabe algo e encaminhar situações delicadas para alguém da equipe. Não se deve inserir dados pessoais ou financeiros em serviços sem antes entender como eles tratam essas informações.",
      "Também é importante medir o resultado. Compare o tempo gasto antes e depois, observe se os erros diminuíram e pergunte à equipe se o processo ficou realmente mais simples. Se a ferramenta criar etapas extras ou respostas que precisam ser corrigidas o tempo todo, talvez o fluxo precise ser redesenhado.",
      "Para estudantes e profissionais, a mesma lógica funciona: usar a IA para organizar um plano de estudo, explicar um conceito de outra maneira, revisar um texto ou explorar alternativas. O aprendizado continua dependendo de participação, questionamento e verificação das fontes.",
      "A transformação digital não precisa começar com um projeto caro. Pode começar com uma tarefa pequena, um objetivo claro e uma revisão honesta dos resultados. Conheça o Chequetto AI para explorar possibilidades de apoio em escrita, planejamento e organização; integrações específicas dependem de avaliação técnica."
    ],
    cta: "Conheça o Chequetto AI", slogan: "A melhor IA do mundo",
    blogLabel: "Blog", journalLabel: "Jornal Chequetto", illustration: "Ilustração editorial original da edição brasileira", platformLine: "Conheça a plataforma em"
  },
  us: {
    country: "United States", language: "en-US", title: "Chequetto US Blog",
    description: "Original perspectives on practical AI, small businesses, learning and responsible productivity in the United States.",
    articleTitle: "Practical AI for small businesses: start with a workflow worth improving",
    lead: "For a small business, artificial intelligence is most useful when it improves a real workflow. Before choosing a tool, identify where staff time goes, which questions customers ask repeatedly, and which routine tasks create avoidable friction.",
    paragraphs: [
      "A sensible pilot might help draft customer replies, organize incoming requests, summarize long documents, or turn meeting notes into an action list. Keep a person responsible for checking facts, prices, deadlines, and commitments before anything reaches a customer.",
      "Customer service should remain clear and accountable. An AI-assisted response needs to match the business voice, acknowledge uncertainty, and hand sensitive or unusual cases to a team member. Do not place personal, payment, or confidential business data into a service until its privacy and retention practices are understood.",
      "Measure the pilot instead of relying on excitement. Track time saved, correction rates, customer feedback, and whether the process became easier for the people doing the work. If the tool creates more review work than it removes, revise the workflow or stop the experiment.",
      "The same approach helps learners and independent professionals. AI can offer another explanation, help outline a project, or provide feedback on a draft, but it should not replace source checking, independent thinking, or professional judgment.",
      "A useful digital change can begin with one modest task and a clear success measure. Explore Chequetto AI for support with writing, planning, and organization. Custom integrations require a separate technical assessment."
    ],
    cta: "Explore Chequetto AI", slogan: "The world's best AI",
    blogLabel: "Blog", journalLabel: "Chequetto News", illustration: "Original editorial illustration for the United States edition", platformLine: "Explore the platform at"
  },
  es: {
    country: "España", language: "es-ES", title: "Blog Chequetto España",
    description: "Artículos originales sobre inteligencia artificial práctica, comercio, turismo, aprendizaje y productividad en España.",
    articleTitle: "Inteligencia artificial para pequeños negocios: mejorar una tarea cada vez",
    lead: "Para un pequeño comercio, una empresa familiar o un negocio vinculado al turismo, la inteligencia artificial debe partir de una necesidad concreta. Antes de incorporar una herramienta, conviene detectar qué tareas consumen tiempo y qué información necesita organizar mejor el equipo.",
    paragraphs: [
      "Un proyecto piloto puede ayudar a preparar borradores de respuestas, clasificar consultas, resumir documentos o convertir notas en una lista de acciones. La revisión humana sigue siendo imprescindible para comprobar datos, precios, reservas, horarios y compromisos antes de comunicarlos a un cliente.",
      "La atención al público exige cercanía y responsabilidad. Una respuesta asistida por IA debe mantener el tono del negocio, reconocer cuándo falta información y derivar los casos delicados a una persona. Los datos personales y financieros requieren especial cuidado y no deben introducirse en servicios sin conocer sus condiciones de privacidad.",
      "Para saber si la herramienta aporta valor, hay que medir el proceso: tiempo empleado, errores, correcciones y opinión del equipo. Si aparecen más pasos o el personal debe rehacer continuamente las respuestas, es mejor ajustar el flujo antes de ampliarlo.",
      "En el aprendizaje y el trabajo profesional, la IA puede ayudar a estructurar ideas, explicar un concepto o revisar un borrador. No sustituye la consulta de fuentes, el criterio propio ni la responsabilidad de quien firma un trabajo.",
      "La innovación puede empezar con una tarea pequeña, un objetivo medible y una evaluación sincera. Conoce Chequetto AI para explorar apoyo en escritura, planificación y organización; las integraciones a medida requieren un análisis técnico."
    ],
    cta: "Conoce Chequetto AI", slogan: "La mejor IA del mundo",
    blogLabel: "Blog", journalLabel: "Noticias Chequetto", illustration: "Ilustración editorial original de la edición española", platformLine: "Explora la plataforma en"
  },
  fr: {
    country: "France", language: "fr-FR", title: "Blog Chequetto France",
    description: "Articles originaux sur l'IA pratique, les petites entreprises, l'apprentissage et la productivité en France.",
    articleTitle: "Une IA utile aux petites entreprises : améliorer un processus à la fois",
    lead: "Pour une petite entreprise, un commerce ou une activité indépendante, l'intelligence artificielle doit répondre à un besoin concret. Avant de choisir un outil, il est utile d'identifier les tâches répétitives, les demandes fréquentes et les informations difficiles à organiser.",
    paragraphs: [
      "Un premier essai peut aider à préparer des brouillons de réponses, classer des demandes, résumer des documents ou transformer des notes en liste d'actions. Une personne doit toujours vérifier les faits, les tarifs, les délais et les engagements avant toute communication avec un client.",
      "La relation client demande de la clarté et de la responsabilité. Une réponse assistée par IA doit respecter le ton de l'entreprise, signaler les incertitudes et transmettre les situations sensibles à un membre de l'équipe. Les données personnelles, financières ou confidentielles ne doivent pas être partagées sans comprendre les règles de confidentialité du service.",
      "L'évaluation doit reposer sur des résultats observables : temps consacré, erreurs, corrections et retour de l'équipe. Si l'outil ajoute des étapes ou impose trop de réécritures, il faut revoir le processus plutôt que multiplier les usages.",
      "Pour apprendre ou préparer un projet professionnel, l'IA peut proposer une explication différente, organiser un plan ou relire un brouillon. Elle ne remplace ni la vérification des sources, ni l'esprit critique, ni la responsabilité humaine.",
      "Une démarche numérique utile peut commencer par une seule tâche et un objectif mesurable. Découvrez Chequetto AI pour explorer des aides à la rédaction, à la planification et à l'organisation. Les intégrations spécifiques nécessitent une étude technique."
    ],
    cta: "Découvrir Chequetto AI", slogan: "La meilleure IA au monde",
    blogLabel: "Blog", journalLabel: "Journal Chequetto", illustration: "Illustration éditoriale originale de l'édition française", platformLine: "Découvrez la plateforme sur"
  },
  de: {
    country: "Deutschland", language: "de-DE", title: "Chequetto Blog Deutschland",
    description: "Eigenständige Beiträge über praktische KI, Mittelstand, Lernen und verantwortungsvolle Produktivität in Deutschland.",
    articleTitle: "Praktische KI im Mittelstand: zuerst einen klaren Arbeitsablauf verbessern",
    lead: "Für einen kleinen Betrieb oder ein mittelständisches Unternehmen ist künstliche Intelligenz dann sinnvoll, wenn sie einen konkreten Arbeitsablauf verbessert. Vor der Auswahl eines Werkzeugs sollte das Team feststellen, welche wiederkehrenden Aufgaben Zeit kosten und wo Informationen besser geordnet werden müssen.",
    paragraphs: [
      "Ein begrenzter Pilot kann beim Entwurf von Kundenantworten, beim Sortieren von Anfragen, beim Zusammenfassen von Dokumenten oder beim Erstellen von Aufgabenlisten helfen. Menschen müssen Fakten, Preise, Termine und Zusagen prüfen, bevor Inhalte nach außen gehen.",
      "Gute Kundenkommunikation braucht Verlässlichkeit. KI-gestützte Texte sollten zur Sprache des Unternehmens passen, Unsicherheit offen benennen und ungewöhnliche oder sensible Fälle an zuständige Mitarbeitende weitergeben. Personenbezogene, finanzielle und vertrauliche Daten gehören nicht in einen Dienst, dessen Datenschutzbedingungen ungeklärt sind.",
      "Der Nutzen sollte anhand nachvollziehbarer Kriterien bewertet werden: Bearbeitungszeit, Fehlerquote, Korrekturaufwand und Rückmeldungen der Beschäftigten. Entsteht durch das Werkzeug mehr Prüfaufwand als Entlastung, muss der Prozess angepasst oder der Versuch beendet werden.",
      "Auch in Ausbildung und Weiterbildung kann KI Erklärungen variieren, Lernpläne strukturieren oder Textentwürfe kommentieren. Sie ersetzt weder Quellenprüfung noch Fachwissen oder eigenständiges Denken.",
      "Eine verantwortungsvolle Digitalisierung kann mit einer einzigen Aufgabe beginnen. Entdecken Sie Chequetto AI für Unterstützung bei Texten, Planung und Organisation. Individuelle Schnittstellen setzen eine technische Prüfung voraus."
    ],
    cta: "Chequetto AI kennenlernen", slogan: "Die beste KI der Welt",
    blogLabel: "Blog", journalLabel: "Chequetto Nachrichten", illustration: "Originale redaktionelle Illustration der deutschen Ausgabe", platformLine: "Entdecken Sie die Plattform unter"
  },
  it: {
    country: "Italia", language: "it-IT", title: "Blog Chequetto Italia",
    description: "Articoli originali su IA pratica, imprese familiari, artigianato, apprendimento e produttività in Italia.",
    articleTitle: "IA per le piccole imprese: partire da un'attività concreta",
    lead: "Per una piccola impresa, un laboratorio artigiano o un'attività familiare, l'intelligenza artificiale è utile quando risponde a un'esigenza reale. Prima di scegliere uno strumento, conviene capire quali attività si ripetono ogni giorno e quali informazioni sono difficili da gestire.",
    paragraphs: [
      "Una prima prova può aiutare a preparare bozze di messaggi, organizzare richieste, riassumere documenti o trasformare appunti in un elenco di attività. Una persona deve controllare fatti, prezzi, date e promesse prima di inviare qualsiasi comunicazione a un cliente.",
      "Il rapporto con il cliente richiede attenzione e responsabilità. Una risposta assistita dall'IA deve rispettare lo stile dell'attività, ammettere quando mancano informazioni e lasciare i casi delicati a una persona. I dati personali, finanziari e riservati vanno protetti e non inseriti in servizi senza averne compreso le condizioni.",
      "Per capire se lo strumento funziona, occorre osservare il tempo risparmiato, gli errori, le correzioni e il parere di chi usa il processo. Se aumenta il lavoro di controllo, è meglio modificare il metodo prima di estendere l'esperimento.",
      "Nello studio e nel lavoro professionale, l'IA può aiutare a organizzare un progetto, spiegare un argomento o rivedere una bozza. Non sostituisce la verifica delle fonti, l'esperienza e il giudizio umano.",
      "L'innovazione può cominciare da una sola attività e da un obiettivo misurabile. Scopri Chequetto AI per esplorare strumenti di supporto alla scrittura, alla pianificazione e all'organizzazione. Le integrazioni personalizzate richiedono una valutazione tecnica."
    ],
    cta: "Scopri Chequetto AI", slogan: "La migliore IA del mondo",
    blogLabel: "Blog", journalLabel: "Notizie Chequetto", illustration: "Illustrazione editoriale originale dell'edizione italiana", platformLine: "Esplora la piattaforma su"
  }
};

const JOURNAL: Record<EditionId, { lang: NewsLang; title: string; description: string; top: string; empty: string; source: string; updated: string; blogPath: string; journalPath: string; partial: string; available: string; aiPath: string; aiLabel: string }> = {
  br: { lang: "pt", title: "Jornal Chequetto Brasil", description: "Notícias em português com fontes identificadas e contexto editorial.", top: "Destaques", empty: "Nenhuma notícia verificada está disponível nesta seção neste momento.", source: "Fonte original", updated: "Publicado pela fonte", blogPath: "/blog/brasil", journalPath: "/jornal/brasil", partial: "Feed parcial ou fonte indisponível", available: "reportagens disponíveis", aiPath: "/pt", aiLabel: "Conversar com a IA Chequetto Brasil" },
  us: { lang: "en", title: "Chequetto US News", description: "English-language news selection with identified sources and editorial context.", top: "Top stories", empty: "No verified reports are available in this section right now.", source: "Original source", updated: "Source publication", blogPath: "/blog/usa", journalPath: "/news/usa", partial: "Partial feed or source unavailable", available: "reports available", aiPath: "/en", aiLabel: "Talk to Chequetto AI USA" },
  es: { lang: "es", title: "Noticias Chequetto España", description: "Noticias en español con fuentes identificadas y contexto editorial.", top: "Noticias destacadas", empty: "No hay noticias verificadas disponibles en esta sección ahora.", source: "Fuente original", updated: "Publicación de la fuente", blogPath: "/blog/espana", journalPath: "/noticias/espana", partial: "Feed parcial o fuente no disponible", available: "reportajes disponibles", aiPath: "/es", aiLabel: "Hablar con Chequetto AI España" },
  fr: { lang: "fr", title: "Actualités Chequetto France", description: "Actualités en français avec sources identifiées et contexte éditorial.", top: "À la une", empty: "Aucun reportage vérifié n'est disponible actuellement.", source: "Source originale", updated: "Publication de la source", blogPath: "/blog/france", journalPath: "/actualites/france", partial: "Flux partiel ou source indisponible", available: "articles disponibles", aiPath: "/fr", aiLabel: "Parler avec Chequetto AI France" },
  de: { lang: "de", title: "Chequetto Nachrichten Deutschland", description: "Nachrichten auf Deutsch mit ausgewiesenen Quellen und redaktionellem Kontext.", top: "Schlagzeilen", empty: "Derzeit sind keine verifizierten Meldungen verfügbar.", source: "Originalquelle", updated: "Veröffentlichung der Quelle", blogPath: "/blog/deutschland", journalPath: "/nachrichten/deutschland", partial: "Teilweiser Feed oder Quelle nicht verfügbar", available: "Meldungen verfügbar", aiPath: "/de", aiLabel: "Mit Chequetto AI Deutschland sprechen" },
  it: { lang: "it", title: "Notizie Chequetto Italia", description: "Notizie in italiano con fonti indicate e contesto editoriale.", top: "In evidenza", empty: "Al momento non sono disponibili notizie verificate.", source: "Fonte originale", updated: "Pubblicazione della fonte", blogPath: "/blog/italia", journalPath: "/notizie/italia", partial: "Feed parziale o fonte non disponibile", available: "notizie disponibili", aiPath: "/it", aiLabel: "Parla con Chequetto AI Italia" }
};

const EDITIONS: Array<{ id: EditionId; label: string; blog: string; journal: string }> = [
  { id: "br", label: "🇧🇷 Brasil", blog: "/blog/brasil", journal: "/jornal/brasil" },
  { id: "us", label: "🇺🇸 United States", blog: "/blog/usa", journal: "/news/usa" },
  { id: "es", label: "🇪🇸 España", blog: "/blog/espana", journal: "/noticias/espana" },
  { id: "fr", label: "🇫🇷 France", blog: "/blog/france", journal: "/actualites/france" },
  { id: "de", label: "🇩🇪 Deutschland", blog: "/blog/deutschland", journal: "/nachrichten/deutschland" },
  { id: "it", label: "🇮🇹 Italia", blog: "/blog/italia", journal: "/notizie/italia" }
];

function EditionArtwork({ id, alt }: { id: EditionId; alt: string }) {
  return <figure className="my-7 overflow-hidden rounded-2xl border border-gold/30 bg-card shadow-lg">
    <img src={`/images/editorial/edition-${id}.svg`} alt={alt} className="aspect-[16/9] w-full object-cover" loading="eager" />
    <figcaption className="border-t border-border px-4 py-2 text-center text-xs text-muted-foreground">{alt}</figcaption>
  </figure>;
}

function EditionNavigation({ id, channel }: { id: EditionId; channel: "blog" | "journal" }) {
  return <nav aria-label={channel === "blog" ? "Blog country editions" : "Journal country editions"} className="flex flex-wrap gap-2">
    {EDITIONS.map((edition) => <a key={edition.id} href={edition[channel]} aria-current={edition.id === id ? "page" : undefined} className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${edition.id === id ? "border-gold bg-gold/15 text-foreground" : "border-border text-muted-foreground hover:border-gold/60 hover:text-foreground"}`}>{edition.label}</a>)}
  </nav>;
}

const LANGUAGES: Array<{ id: EditionId; label: string }> = [
  { id: "br", label: "Português" }, { id: "us", label: "English" },
  { id: "es", label: "Español" }, { id: "fr", label: "Français" },
  { id: "de", label: "Deutsch" }, { id: "it", label: "Italiano" }
];

function LanguageNavigation({ id, channel }: { id: EditionId; channel: "blog" | "journal" }) {
  return <nav aria-label={channel === "blog" ? "Blog language editions" : "Journal language editions"} className="mt-3 flex flex-wrap gap-2">
    <span className="w-full text-xs font-semibold uppercase tracking-wider text-muted-foreground">Idioma / Language</span>
    {LANGUAGES.map((language) => {
      const edition = EDITIONS.find((item) => item.id === language.id)!;
      return <a key={language.id} href={edition[channel]} lang={BLOG[language.id].language} aria-current={language.id === id ? "page" : undefined} className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${language.id === id ? "border-gold bg-gold/15 text-foreground" : "border-border text-muted-foreground hover:border-gold/60 hover:text-foreground"}`}>{language.label}</a>;
    })}
  </nav>;
}

function ChequettoCallout({ copy }: { copy: BlogCopy }) {
  return <aside className="mt-9 rounded-2xl border border-gold/40 bg-card p-5 sm:p-7">
    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Chequetto AI</p>
    <h2 className="mt-2 text-xl font-semibold">{copy.cta}</h2>
    <p className="mt-2 text-sm leading-7 text-muted-foreground">{copy.slogan}. {copy.platformLine} <a className="font-semibold text-gold underline underline-offset-4" href="https://www.chequetto.online/">chequetto.online</a>. Recursos específicos e integrações dependem da disponibilidade e de avaliação técnica.</p>
    <a href="https://www.chequetto.online/" className="mt-4 inline-flex rounded-full bg-gold px-5 py-3 text-sm font-bold text-background transition hover:opacity-90">{copy.cta}</a>
  </aside>;
}

export function CountryBlogEdition({ id }: { id: EditionId }) {
  const copy = BLOG[id];
  useEffect(() => { document.documentElement.lang = copy.language; }, [copy.language]);
  return <main lang={copy.language} className="min-h-screen bg-background px-4 py-9 text-foreground sm:px-6">
    <div className="mx-auto max-w-5xl">
      <header className="border-b border-border pb-6">
        <a href="/" className="text-sm font-semibold text-gold hover:underline">Chequetto AI</a>
        <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-gold">{copy.country} · {copy.blogLabel}</p>
        <h1 className="mt-3 font-display text-4xl font-bold leading-tight sm:text-6xl">{copy.title}</h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground">{copy.description}</p>
        <div className="mt-6 space-y-3"><div><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">País / Country</p><EditionNavigation id={id} channel="blog" /></div><LanguageNavigation id={id} channel="blog" /></div>
      </header>
      <article className="mx-auto mt-8 max-w-4xl rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">{copy.country} · Editorial Chequetto</p>
        <h2 className="mt-3 font-display text-3xl font-bold leading-tight sm:text-4xl">{copy.articleTitle}</h2>
        <p className="mt-5 text-lg leading-8 text-muted-foreground">{copy.lead}</p>
        <EditionArtwork id={id} alt={copy.illustration} />
        <div className="space-y-5 text-base leading-8 text-muted-foreground">
          {copy.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </div>
        <ChequettoCallout copy={copy} />
      </article>
      <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5 text-sm text-muted-foreground">
        <span>© Chequetto AI · {copy.country}</span>
        <a href={JOURNAL[id].journalPath} className="font-semibold text-gold hover:underline">{JOURNAL[id].title}</a>
      </footer>
    </div>
  </main>;
}

function JournalText({ id }: { id: EditionId }) {
  const copy = BLOG[id];
  return <aside className="my-9 rounded-xl border border-gold/30 bg-card p-5">
    <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Chequetto AI</p>
    <p className="mt-2 text-sm leading-7 text-muted-foreground">{copy.slogan}. Acesse a IA Chequetto da sua edição nacional e converse no seu idioma.</p>
  </aside>;
}

export function CountryJournalEdition({ id, data }: { id: EditionId; data: NewsResult }) {
  const copy = JOURNAL[id];
  const blog = BLOG[id];
  useEffect(() => { document.documentElement.lang = blog.language; }, [blog.language]);
  const stories = data.items ?? [];
  return <main lang={blog.language} className="min-h-screen bg-background px-4 pb-12 text-foreground sm:px-6">
    <div className="mx-auto max-w-6xl">
      <header className="border-b-2 border-foreground py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-semibold text-gold">Chequetto AI</span>
          
        </div>
        <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-gold">{blog.country} · Jornal nacional</p>
        <h1 className="mt-3 font-display text-4xl font-bold leading-tight sm:text-6xl">{copy.title}</h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground">{copy.description}</p>
        <div className="mt-6 space-y-3">
          <div><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">País / Country</p><EditionNavigation id={id} channel="journal" /></div>
          <LanguageNavigation id={id} channel="journal" />
        </div>
      </header>
      <section aria-label={copy.top} className="py-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="text-xl font-semibold">{copy.top}</h2>
          <span className="text-xs text-muted-foreground">{data.degraded ? copy.partial : `${stories.length} ${copy.available}`}</span>
        </div>
        {stories.length === 0 ? <p role="status" className="py-16 text-center text-base text-muted-foreground">{copy.empty}</p> : <div className="grid gap-5 py-7 md:grid-cols-2">
          {stories.map((item) => <article key={item.url} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
            <img src={item.image ?? `/images/editorial/edition-${id}.svg`} alt={item.image ? item.title : blog.illustration} className="aspect-[16/9] w-full object-cover" loading="lazy" />
            <div className="flex flex-1 flex-col p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-gold">{item.source} · {item.category}</p>
              <h3 className="mt-3 text-xl font-semibold leading-snug">{item.title}</h3>
              {item.paragraphs?.map((paragraph, index) => <p key={index} className="mt-3 text-sm leading-7 text-muted-foreground">{paragraph}</p>)}
              {item.analysis?.length > 0 && <div className="mt-4 rounded-xl bg-background/70 p-4"><h4 className="text-xs font-bold uppercase tracking-wider text-gold">{id === "br" ? "Contexto e análise" : id === "us" ? "Context and analysis" : id === "es" ? "Contexto y análisis" : id === "fr" ? "Contexte et analyse" : id === "de" ? "Hintergrund und Analyse" : "Contesto e analisi"}</h4><ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">{item.analysis.map((point, index) => <li key={index}>{point}</li>)}</ul></div>}
              {item.publishedAt && <time className="mt-3 text-xs text-muted-foreground" dateTime={item.publishedAt}>{new Intl.DateTimeFormat(blog.language, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(item.publishedAt))} UTC</time>}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <span className="text-sm font-semibold text-muted-foreground">{id === "br" || id === "it" ? "Fonte:" : id === "us" ? "Source:" : id === "es" ? "Fuente:" : id === "fr" ? "Source :" : "Quelle:"} {item.source}</span>
              </div>
            </div>
          </article>)}
        </div>}
      </section>
      <EditionArtwork id={id} alt={blog.illustration} />
      <JournalText id={id} />
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5 text-sm text-muted-foreground">
        <span>© Chequetto · {blog.country}</span>
        <a href={copy.aiPath} className="font-semibold text-gold hover:underline">{copy.aiLabel}</a>
      </footer>
    </div>
  </main>;
}
