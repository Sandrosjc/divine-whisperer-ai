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
  aiPath: string;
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
    cta: "Conheça o Chequetto AI", slogan: "A melhor IA do mundo", aiPath: "/pt",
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
    cta: "Explore Chequetto AI", slogan: "The world's best AI", aiPath: "/en",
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
    cta: "Conoce Chequetto AI", slogan: "La mejor IA del mundo", aiPath: "/es",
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
    cta: "Découvrir Chequetto AI", slogan: "La meilleure IA au monde", aiPath: "/fr",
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
    cta: "Chequetto AI kennenlernen", slogan: "Die beste KI der Welt", aiPath: "/de",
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
    cta: "Scopri Chequetto AI", slogan: "La migliore IA del mondo", aiPath: "/it",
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


const NEUTRAL_COPY: Record<EditionId, { blogHeading: string; blogBody: string; journalHeading: string; journalBody: string; journalDescription: string }> = {
  br: { blogHeading: "Conteúdo em preparação", blogBody: "Esta é a estrutura do Blog Chequetto Brasil. Os artigos desta edição serão publicados aqui em uma próxima etapa.", journalHeading: "Edição em preparação", journalBody: "Esta é a estrutura do Jornal Chequetto Brasil. As notícias e reportagens serão publicadas aqui em uma próxima etapa.", journalDescription: "Estrutura da edição brasileira do Jornal Chequetto." },
  us: { blogHeading: "Content in preparation", blogBody: "This is the structure of the Chequetto US Blog. Articles for this edition will be published here in a later stage.", journalHeading: "Edition in preparation", journalBody: "This is the structure of Chequetto US News. News and reports will be published here in a later stage.", journalDescription: "Structure of the United States edition of Chequetto News." },
  es: { blogHeading: "Contenido en preparación", blogBody: "Esta es la estructura del Blog Chequetto España. Los artículos de esta edición se publicarán aquí en una próxima etapa.", journalHeading: "Edición en preparación", journalBody: "Esta es la estructura de Noticias Chequetto España. Las noticias y reportajes se publicarán aquí en una próxima etapa.", journalDescription: "Estructura de la edición española del Jornal Chequetto." },
  fr: { blogHeading: "Contenu en préparation", blogBody: "Voici la structure du Blog Chequetto France. Les articles de cette édition seront publiés ici lors d'une prochaine étape.", journalHeading: "Édition en préparation", journalBody: "Voici la structure du Journal Chequetto France. Les actualités et reportages seront publiés ici lors d'une prochaine étape.", journalDescription: "Structure de l'édition française du Journal Chequetto." },
  de: { blogHeading: "Inhalte in Vorbereitung", blogBody: "Dies ist die Struktur des Chequetto Blogs Deutschland. Beiträge für diese Ausgabe werden in einer späteren Phase hier veröffentlicht.", journalHeading: "Ausgabe in Vorbereitung", journalBody: "Dies ist die Struktur der Chequetto Nachrichten Deutschland. Nachrichten und Berichte werden in einer späteren Phase hier veröffentlicht.", journalDescription: "Struktur der deutschen Ausgabe der Chequetto Nachrichten." },
  it: { blogHeading: "Contenuti in preparazione", blogBody: "Questa è la struttura del Blog Chequetto Italia. Gli articoli di questa edizione saranno pubblicati qui in una fase successiva.", journalHeading: "Edizione in preparazione", journalBody: "Questa è la struttura delle Notizie Chequetto Italia. Le notizie e i reportage saranno pubblicati qui in una fase successiva.", journalDescription: "Struttura dell'edizione italiana del Giornale Chequetto." }
};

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
    <p className="mt-2 text-sm leading-7 text-muted-foreground">{copy.slogan}. {copy.platformLine} Chequetto AI {copy.country}.</p>
    <a href={copy.aiPath} className="mt-4 inline-flex rounded-full bg-gold px-5 py-3 text-sm font-bold text-background transition hover:opacity-90">{copy.cta}</a>
  </aside>;
}

export function CountryBlogEdition({ id }: { id: EditionId }) {
  const copy = BLOG[id];
  const neutral = NEUTRAL_COPY[id];
  useEffect(() => { document.documentElement.lang = copy.language; }, [copy.language]);
  return <main lang={copy.language} className="min-h-screen bg-background px-4 py-9 text-foreground sm:px-6">
    <div className="mx-auto max-w-5xl">
      <header className="border-b border-border pb-6">
        <a href="/" className="text-sm font-semibold text-gold hover:underline">Chequetto AI</a>
        <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-gold">{copy.country} · {copy.blogLabel}</p>
        <h1 className="mt-3 font-display text-4xl font-bold leading-tight sm:text-6xl">{copy.title}</h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground">{neutral.blogBody}</p>
        <div className="mt-6 space-y-3"><div><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">País / Country</p><EditionNavigation id={id} channel="blog" /></div><LanguageNavigation id={id} channel="blog" /></div>
      </header>
      <section aria-labelledby="blog-placeholder-title" className="mx-auto mt-8 max-w-4xl rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">{copy.country} · Chequetto Editorial</p>
        <h2 id="blog-placeholder-title" className="mt-3 font-display text-3xl font-bold leading-tight sm:text-4xl">{neutral.blogHeading}</h2>
        <p className="mt-5 text-base leading-8 text-muted-foreground">{neutral.blogBody}</p>
      </section>
      <ChequettoCallout copy={copy} />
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

export function CountryJournalEdition({ id }: { id: EditionId }) {
  const copy = JOURNAL[id];
  const blog = BLOG[id];
  const neutral = NEUTRAL_COPY[id];
  useEffect(() => { document.documentElement.lang = blog.language; }, [blog.language]);
  return <main lang={blog.language} className="min-h-screen bg-background px-4 pb-12 text-foreground sm:px-6">
    <div className="mx-auto max-w-6xl">
      <header className="border-b-2 border-foreground py-6">
        <a href="/" className="font-semibold text-gold hover:underline">Chequetto AI</a>
        <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-gold">{blog.country} · Jornal nacional</p>
        <h1 className="mt-3 font-display text-4xl font-bold leading-tight sm:text-6xl">{copy.title}</h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground">{neutral.journalDescription}</p>
        <div className="mt-6 space-y-3">
          <div><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">País / Country</p><EditionNavigation id={id} channel="journal" /></div>
          <LanguageNavigation id={id} channel="journal" />
        </div>
      </header>
      <section aria-labelledby="journal-placeholder-title" className="py-12">
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center sm:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Chequetto · {blog.country}</p>
          <h2 id="journal-placeholder-title" className="mt-4 text-2xl font-semibold">{neutral.journalHeading}</h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-muted-foreground">{neutral.journalBody}</p>
        </div>
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5 text-sm text-muted-foreground">
        <span>© Chequetto · {blog.country}</span>
        <a href={copy.aiPath} className="font-semibold text-gold hover:underline">{copy.aiLabel}</a>
      </footer>
    </div>
  </main>;
}
