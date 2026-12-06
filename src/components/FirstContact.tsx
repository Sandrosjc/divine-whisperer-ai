import { Link } from "@tanstack/react-router";
import {
  ArrowUp, BookOpen, BriefcaseBusiness, ChevronDown, ChevronRight, Clock3, GraduationCap,
  Home, Lightbulb, LogIn, Menu, Moon, Search, Settings, Share2, Sparkles,
  Sun, Users, Utensils, X, MessageCircle, Globe, Cpu, Music2, HeartPulse, Mic, MicOff, Newspaper,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/Logo";
import { CosmicBurst } from "@/components/CosmicBurst";
import { ShareActions } from "@/components/ShareActions";
import { dailyPill, pickLang, soulText, type Lang } from "@/lib/soul-engine";
import { useI18n } from "@/lib/i18n";
import { readEditorialNews } from "@/lib/news.functions";
import type { NewsLang, EditorialItem } from "@/lib/news.server";

type Msg = { role: "me" | "chq"; text: string };
const LOCK_CARD: Record<Lang, { message: string; button: string; alternative: string }> = {
  pt: { message: "Crie sua conta gratuita para salvar seu histórico.", alternative: "Ou navegue sem salvar seu histórico.", button: "Criar conta gratuita" },
  en: { message: "Create a free account to save your conversation history.", alternative: "Or browse without saving your history.", button: "Create free account" },
  es: { message: "Crea tu cuenta gratuita para guardar tu historial.", alternative: "O navega sin guardar tu historial.", button: "Crear cuenta gratuita" },
  fr: { message: "Créez un compte gratuit pour enregistrer votre historique.", alternative: "Ou continuez sans enregistrer votre historique.", button: "Créer un compte gratuit" },
  de: { message: "Erstellen Sie ein kostenloses Konto, um Ihren Verlauf zu speichern.", alternative: "Oder nutzen Sie Chequetto ohne gespeicherten Verlauf.", button: "Kostenloses Konto erstellen" },
  it: { message: "Crea un account gratuito per salvare la cronologia.", alternative: "Oppure continua senza salvare la cronologia.", button: "Crea un account gratuito" },
};


const UI_COPY: Record<NewsLang, Record<string, string>> = {
  pt: { newChat:"Novo chat", search:"Pesquisar na conversa", history:"Histórico e conversas", searchPlaceholder:"Buscar nesta conversa...", specialties:"Especialidades", settings:"Configurações", account:"Minha conta", faq:"FAQ / Dúvidas", blog:"Blog & Artigos", tagline:"Inteligência, conhecimento e praticidade em um só lugar.", identity:"Inteligência artificial brasileira", online:"Online", languages:"Idiomas disponíveis", countries:"Todos os países", assistant:"Seu assistente inteligente", login:"Já tem uma conta? Entrar", idea:"Criar uma ideia", learn:"Aprender algo novo", organize:"Organizar minha rotina", noResults:"Nenhuma mensagem desta conversa corresponde à busca.", send:"Enviar mensagem", stopVoice:"Parar gravação de voz", startVoice:"Começar gravação de voz", createAccount:"Crie sua conta gratuita para salvar e continuar nossas conversas com calma.", choose:"Escolha sua experiência", plans:"Planos / Modelos", plansSub:"Encontre o assistente que combina com seu momento. Conheça cada opção.", affiliates:"Programa de afiliados", affiliatesSub:"Quer indicar o Chequetto? Conheça o programa e fale com nossa equipe.", contact:"Falar com a equipe", footer:"Uma experiência inteligente, acolhedora e em constante evolução." },
  en: { newChat:"New chat", search:"Search conversation", history:"History & conversations", searchPlaceholder:"Search this conversation...", specialties:"Specialties", settings:"Settings", account:"My account", faq:"FAQ / Help", blog:"Blog & Articles", tagline:"Intelligence, knowledge and practicality in one place.", identity:"Artificial intelligence for everyone", online:"Online", languages:"Available languages", countries:"All countries", assistant:"Your intelligent assistant", login:"Already have an account? Sign in", idea:"Create an idea", learn:"Learn something new", organize:"Organize my routine", noResults:"No messages in this conversation match your search.", send:"Send message", stopVoice:"Stop voice recording", startVoice:"Start voice recording", createAccount:"Create a free account to save and continue your conversations.", choose:"Choose your experience", plans:"Plans / Models", plansSub:"Find the assistant that fits your needs. Explore each option.", affiliates:"Affiliate program", affiliatesSub:"Want to recommend Chequetto? Explore the program and contact our team.", contact:"Contact our team", footer:"An intelligent, welcoming experience that keeps evolving." },
  es: { newChat:"Nuevo chat", search:"Buscar en la conversación", history:"Historial y conversaciones", searchPlaceholder:"Buscar en esta conversación...", specialties:"Especialidades", settings:"Ajustes", account:"Mi cuenta", faq:"FAQ / Ayuda", blog:"Blog y artículos", tagline:"Inteligencia, conocimiento y practicidad en un solo lugar.", identity:"Inteligencia artificial para todos", online:"En línea", languages:"Idiomas disponibles", countries:"Todos los países", assistant:"Tu asistente inteligente", login:"¿Ya tienes cuenta? Iniciar sesión", idea:"Crear una idea", learn:"Aprender algo nuevo", organize:"Organizar mi rutina", noResults:"Ningún mensaje de esta conversación coincide con la búsqueda.", send:"Enviar mensaje", stopVoice:"Detener grabación de voz", startVoice:"Iniciar grabación de voz", createAccount:"Crea una cuenta gratuita para guardar y continuar nuestras conversaciones.", choose:"Elige tu experiencia", plans:"Planes / Modelos", plansSub:"Encuentra el asistente que mejor se adapta a ti. Conoce cada opción.", affiliates:"Programa de afiliados", affiliatesSub:"¿Quieres recomendar Chequetto? Conoce el programa y contacta con nuestro equipo.", contact:"Contactar con el equipo", footer:"Una experiencia inteligente, cercana y en constante evolución." },
  fr: { newChat:"Nouveau chat", search:"Rechercher dans la conversation", history:"Historique et conversations", searchPlaceholder:"Rechercher dans cette conversation...", specialties:"Spécialités", settings:"Paramètres", account:"Mon compte", faq:"FAQ / Aide", blog:"Blog et articles", tagline:"Intelligence, savoir et praticité réunis.", identity:"Intelligence artificielle pour tous", online:"En ligne", languages:"Langues disponibles", countries:"Tous les pays", assistant:"Votre assistant intelligent", login:"Déjà un compte ? Se connecter", idea:"Créer une idée", learn:"Apprendre quelque chose", organize:"Organiser mon quotidien", noResults:"Aucun message de cette conversation ne correspond à la recherche.", send:"Envoyer le message", stopVoice:"Arrêter l’enregistrement vocal", startVoice:"Démarrer l’enregistrement vocal", createAccount:"Créez un compte gratuit pour sauvegarder et poursuivre vos conversations.", choose:"Choisissez votre expérience", plans:"Offres / Modèles", plansSub:"Trouvez l’assistant adapté à vos besoins. Découvrez chaque option.", affiliates:"Programme d’affiliation", affiliatesSub:"Envie de recommander Chequetto ? Découvrez le programme et contactez-nous.", contact:"Contacter l’équipe", footer:"Une expérience intelligente, accueillante et en constante évolution." },
  de: { newChat:"Neuer Chat", search:"Unterhaltung durchsuchen", history:"Verlauf und Unterhaltungen", searchPlaceholder:"Diese Unterhaltung durchsuchen...", specialties:"Fachgebiete", settings:"Einstellungen", account:"Mein Konto", faq:"FAQ / Hilfe", blog:"Blog und Artikel", tagline:"Intelligenz, Wissen und Alltagstauglichkeit an einem Ort.", identity:"Künstliche Intelligenz für alle", online:"Online", languages:"Verfügbare Sprachen", countries:"Alle Länder", assistant:"Ihr intelligenter Assistent", login:"Bereits ein Konto? Anmelden", idea:"Eine Idee entwickeln", learn:"Etwas Neues lernen", organize:"Meinen Alltag organisieren", noResults:"Keine Nachricht in dieser Unterhaltung passt zur Suche.", send:"Nachricht senden", stopVoice:"Sprachaufnahme beenden", startVoice:"Sprachaufnahme starten", createAccount:"Erstellen Sie ein kostenloses Konto, um Gespräche zu speichern und fortzusetzen.", choose:"Wählen Sie Ihr Erlebnis", plans:"Tarife / Modelle", plansSub:"Finden Sie den passenden Assistenten. Entdecken Sie die Optionen.", affiliates:"Partnerprogramm", affiliatesSub:"Möchten Sie Chequetto empfehlen? Informieren Sie sich und kontaktieren Sie uns.", contact:"Team kontaktieren", footer:"Ein intelligentes, herzliches Erlebnis, das sich ständig weiterentwickelt." },
  it: { newChat:"Nuova chat", search:"Cerca nella conversazione", history:"Cronologia e conversazioni", searchPlaceholder:"Cerca in questa conversazione...", specialties:"Specialità", settings:"Impostazioni", account:"Il mio account", faq:"FAQ / Aiuto", blog:"Blog e articoli", tagline:"Intelligenza, conoscenza e praticità in un unico posto.", identity:"Intelligenza artificiale per tutti", online:"Online", languages:"Lingue disponibili", countries:"Tutti i paesi", assistant:"Il tuo assistente intelligente", login:"Hai già un account? Accedi", idea:"Crea un'idea", learn:"Impara qualcosa di nuovo", organize:"Organizza la mia routine", noResults:"Nessun messaggio di questa conversazione corrisponde alla ricerca.", send:"Invia messaggio", stopVoice:"Interrompi registrazione vocale", startVoice:"Avvia registrazione vocale", createAccount:"Crea un account gratuito per salvare e continuare le conversazioni.", choose:"Scegli la tua esperienza", plans:"Piani / Modelli", plansSub:"Trova l'assistente adatto a te. Scopri ogni opzione.", affiliates:"Programma di affiliazione", affiliatesSub:"Vuoi consigliare Chequetto? Scopri il programma e contatta il team.", contact:"Contatta il team", footer:"Un'esperienza intelligente, accogliente e in continua evoluzione." },
};

const PLAN_LINKS = [
  { name: "Grátis", href: "/planos/gratis" },
  { name: "Social", href: "/planos/social" },
  { name: "Estudante", href: "/planos/estudante" },
  { name: "Culinário", href: "/planos/culinario" },
  { name: "Família", href: "/planos/familia", featured: true },
  { name: "Casa Inteligente", href: "/planos/casa-inteligente" },
  { name: "Profissões", href: "/planos/profissoes" },
  { name: "Empresa", href: "/planos/empresa" },
];

const SPECIALTIES = [
  { label: "Culinária", icon: Utensils, prompt: "Quero ajuda com culinária e receitas." },
  { label: "Cursos", icon: GraduationCap, prompt: "Quero encontrar um caminho de aprendizado ou curso." },
  { label: "Social", icon: Users, prompt: "Quero ajuda com comunicação e organização pessoal." },
  { label: "Saúde", icon: HeartPulse, prompt: "Quero informações gerais para cuidar melhor do meu bem-estar." },
  { label: "Conhecimento", icon: BookOpen, prompt: "Quero aprender sobre um assunto." },
  { label: "Entretenimento", icon: Music2, prompt: "Quero ideias de entretenimento e lazer." },
  { label: "Negócios", icon: BriefcaseBusiness, prompt: "Quero ajuda para organizar um negócio." },
  { label: "Tecnologia", icon: Cpu, prompt: "Quero ajuda com tecnologia." },
];


const WORLD_COUNTRY_CODES = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
const COUNTRY_LANGUAGE: Record<string, NewsLang> = {
  BR: "pt", AO: "pt", MZ: "pt", PT: "pt", CV: "pt", GW: "pt", ST: "pt", TL: "pt",
  ES: "es", MX: "es", AR: "es", BO: "es", CL: "es", CO: "es", CR: "es", CU: "es",
  DO: "es", EC: "es", SV: "es", GQ: "es", GT: "es", HN: "es", NI: "es", PA: "es",
  PY: "es", PE: "es", PR: "es", UY: "es", VE: "es",
  FR: "fr", DE: "de", AT: "de", CH: "de", IT: "it", SM: "it", VA: "it",
};
const NATIONAL_AI_PATH: Record<NewsLang, string> = {
  pt: "/pt", en: "/en", es: "/es", fr: "/fr", de: "/de", it: "/it",
};
const LANGUAGE_LABELS: Record<NewsLang, string> = {
  pt: "Português", en: "English", es: "Español", fr: "Français", de: "Deutsch", it: "Italiano",
};
const COUNTRY_NAMES = new Intl.DisplayNames(["pt-BR"], { type: "region" });
function countryFlag(code: string) {
  return String.fromCodePoint(...code.toUpperCase().split("").map(c => 127397 + c.charCodeAt(0)));
}

export function FirstContact({ edition }: { edition?: NewsLang } = {}) {
  const { setLang: setAppLanguage } = useI18n();
  const [lang, setLang] = useState<Lang>("pt");
  const [newsLang, setNewsLang] = useState<NewsLang>("pt");
  const [headlines, setHeadlines] = useState<EditorialItem[]>([]);
  const name = "";
  const [draft, setDraft] = useState("");
  const [recording, setRecording] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const recognitionRef = useRef<any>(null);
  const shouldRecordRef = useRef(false);
  const voiceBaseRef = useRef("");
  const voiceFinalRef = useRef("");
  const [ageN] = useState(0);
  const [burst, setBurst] = useState(false);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [quotaUnavailable, setQuotaUnavailable] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [ready, setReady] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [mobilePlansOpen, setMobilePlansOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const end = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("chq-lang");
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const geo = /Sao_Paulo|Fortaleza|Recife|Bahia|Manaus|Belem|Cuiaba|Lisbon|Luanda|Maputo/.test(tz) ? "pt" : /Madrid|Mexico|Bogota|Lima|Santiago|Buenos_Aires|Caracas|Montevideo|Asuncion|La_Paz|Guayaquil/.test(tz) ? "es" : undefined;
    const detected = saved === "pt" || saved === "es" || saved === "en" || saved === "fr" || saved === "de" || saved === "it" ? saved : pickLang(geo);
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("news_lang");
    const requestedEdition: NewsLang = edition ?? (requested === "en" || requested === "pt" || requested === "es" || requested === "fr" || requested === "de" || requested === "it" ? requested : detected);
    setNewsLang(requestedEdition);
    setAppLanguage(requestedEdition);
    const topic = params.get("news_topic");
    if (topic) setDraft(topic.replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").slice(0, 2000));
    const chatLang = requestedEdition;
    setLang(chatLang);
    setAppLanguage(requestedEdition);
    const savedTheme = localStorage.getItem("chq-theme");
    const nextTheme = savedTheme === "dark" || savedTheme === "light" ? savedTheme : "light";
    setTheme(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    document.documentElement.lang = requestedEdition;
    setReady(true);
  }, [setAppLanguage, edition]);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    setHeadlines([]);
    void readEditorialNews({ data: { lang: newsLang, category: "top" } }).then(result => {
      if (active) setHeadlines(result.items.filter(item => item.editorial).slice(0, 2));
    }).catch(() => { if (active) setHeadlines([]); });
    return () => { active = false; };
  }, [ready, newsLang]);

  const newsText = {
    pt: ["Jornal Chequetto", "🔴 Jornal Chequetto: Notícias do Momento", "Acessar o Jornal Completo"],
    en: ["Chequetto Journal", "🔴 Chequetto Journal: Latest News", "Read the Full Journal"],
    es: ["Diario Chequetto", "🔴 Diario Chequetto: Noticias del Momento", "Leer el Diario Completo"],
    fr: ["Journal Chequetto", "🔴 Journal Chequetto : Actualités", "Lire le Journal Complet"],
    de: ["Chequetto Zeitung", "🔴 Chequetto Zeitung: Aktuelle Nachrichten", "Zur Vollständigen Zeitung"],
    it: ["Giornale Chequetto", "🔴 Giornale Chequetto: Ultime Notizie", "Leggi il Giornale Completo"],
  }[newsLang];

  function chooseLang(l: NewsLang) {
    localStorage.setItem("chq-lang", l);
    window.location.assign(NATIONAL_AI_PATH[l]);
  }

  function chooseCountry(code: string) {
    localStorage.setItem("chq-country", code);
    chooseLang(COUNTRY_LANGUAGE[code] ?? "en");
    setLanguageMenuOpen(false);
  }

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("chq-theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, locked]);

  useEffect(() => () => {
    shouldRecordRef.current = false;
    recognitionRef.current?.stop();
  }, []);

  function toggleVoice() {
    if (shouldRecordRef.current) {
      shouldRecordRef.current = false;
      recognitionRef.current?.stop();
      setRecording(false);
      setVoiceError("");
      return;
    }

    const speechWindow = window as Window & {
      SpeechRecognition?: new () => any;
      webkitSpeechRecognition?: new () => any;
    };
    const SpeechRecognitionAPI = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      setVoiceError(lang === "pt" ? "Seu navegador não oferece transcrição de voz. Experimente o Chrome atualizado." : lang === "es" ? "Tu navegador no admite la transcripción de voz. Prueba Chrome actualizado." : "Your browser does not support voice transcription. Try the latest Chrome.");
      return;
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognitionRef.current = recognition;
      voiceBaseRef.current = draft.trim();
      voiceFinalRef.current = "";
      shouldRecordRef.current = true;
      setVoiceError("");
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = newsLang === "pt" ? "pt-BR" : newsLang === "es" ? "es-ES" : newsLang === "fr" ? "fr-FR" : newsLang === "de" ? "de-DE" : newsLang === "it" ? "it-IT" : "en-US";
      recognition.onstart = () => setRecording(true);
      recognition.onresult = (event: any) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0]?.transcript ?? "";
          if (event.results[i].isFinal) voiceFinalRef.current += `${transcript} `;
          else interim += transcript;
        }
        const parts = [voiceBaseRef.current, voiceFinalRef.current.trim(), interim.trim()].filter(Boolean);
        setDraft(parts.join(" ").slice(0, 2000));
      };
      recognition.onerror = (event: any) => {
        if (["not-allowed", "service-not-allowed", "audio-capture"].includes(event.error)) {
          shouldRecordRef.current = false;
          setRecording(false);
          setVoiceError(lang === "pt" ? "Não foi possível acessar o microfone. Verifique a permissão do navegador." : lang === "es" ? "No se pudo acceder al micrófono. Comprueba los permisos del navegador." : "Could not access the microphone. Check your browser permissions.");
        }
      };
      recognition.onend = () => {
        if (!shouldRecordRef.current) {
          setRecording(false);
          return;
        }
        // Alguns navegadores móveis encerram o reconhecimento após uma pausa; mantém a sessão ativa até o segundo toque.
        window.setTimeout(() => {
          if (shouldRecordRef.current) {
            try { recognition.start(); } catch { /* já está iniciando */ }
          }
        }, 250);
      };
      recognition.start();
    } catch {
      shouldRecordRef.current = false;
      setRecording(false);
      setVoiceError(lang === "pt" ? "Não foi possível iniciar o microfone. Tente novamente." : lang === "es" ? "No se pudo iniciar el micrófono. Inténtalo de nuevo." : "Could not start the microphone. Please try again.");
    }
  }

  const t = soulText(lang);
  const visibleMessages = useMemo(() => {
    const term = searchTerm.trim().toLocaleLowerCase();
    return term ? msgs.filter((m) => m.text.toLocaleLowerCase().includes(term)) : msgs;
  }, [msgs, searchTerm]);

  async function ask(n: string, a: number, history: Msg[]): Promise<{ text: string; locked: boolean; unavailable?: boolean }> {
    setBusy(true);
    try {
      const res = await fetch("/api/public/guest-chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: n, age: a, lang: newsLang, messages: history.map(m => ({ role: m.role === "me" ? "user" : "assistant", content: m.text })).slice(-12) }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 402) return { text: "", locked: true };
      if (!res.ok) return { text: "", locked: true, unavailable: true };
      const exhausted = j.limitReached === true || (typeof j.remaining === "number" && j.remaining <= 0) || (typeof j.used === "number" && typeof j.limit === "number" && j.used >= j.limit);
      if (exhausted) return { text: typeof j.text === "string" ? j.text : "", locked: true };
      if (j.text) return { text: j.text as string, locked: false };
    } catch {
      return { text: "", locked: true, unavailable: true };
    } finally {
      setBusy(false);
    }
    return { text: "", locked: true, unavailable: true };
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim().slice(0, 2000);
    if (!text || busy || locked) return;
    setDraft("");
    const next = [...msgs, { role: "me" as const, text }];
    setMsgs(next);
    if (!msgs.some(m => m.role === "me")) setBurst(true);
    const result = await ask(name, ageN, next);
    if (result.text) setMsgs(m => [...m, { role: "chq", text: result.text }]);
    if (result.locked) setLocked(true);
    if (result.unavailable) setQuotaUnavailable(true);
  }

  function newChat() {
    setMsgs([]);
    setDraft("");
    setLocked(false);
    setQuotaUnavailable(false);
    setSearchTerm("");
    setSearchOpen(false);
    inputRef.current?.focus();
  }

  function startSpecialty(prompt: string) {
    setDraft(prompt);
    inputRef.current?.focus();
  }

  async function share() {
    const data = { title: "Chequetto", text: t.shareText, url: "https://www.chequetto.online" };
    if (navigator.share) {
      try { await navigator.share(data); } catch { /* cancelled */ }
    } else {
      await navigator.clipboard.writeText(`${data.text} ${data.url}`);
    }
  }

  if (!ready) return <div className="flex min-h-screen items-center justify-center"><Logo size={48} /></div>;

  return (
    <main className="min-h-screen bg-background text-foreground">
      {burst && <CosmicBurst name="Chequetto" onDone={() => setBurst(false)} />}
      <div className="mx-auto grid min-h-screen max-w-[1800px] grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)_278px]">
        <aside className="border-b border-border bg-card/80 px-4 py-4 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-e lg:px-5 lg:py-6">
          <div className="flex items-center justify-between">
            <a href={NATIONAL_AI_PATH[newsLang]} className="flex items-center gap-2.5" aria-label="Chequetto">
              <Logo size={38} />
              <span className="font-display text-2xl font-semibold tracking-wide">Chequetto</span>
            </a>
            <span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-1 text-[9px] font-semibold uppercase tracking-wider text-gold">AI</span>
          </div>
          <Button onClick={newChat} className="mt-7 w-full justify-start gap-2 bg-[#0F172A] text-white hover:bg-[#1E293B]">
            <Sparkles size={16} /> {UI_COPY[newsLang].newChat}
          </Button>
          <div className="mt-5 space-y-1">
            <button type="button" onClick={() => { setSearchOpen(v => !v); setSearchTerm(""); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-secondary hover:text-foreground">
              <Search size={17} /> {UI_COPY[newsLang].search}
            </button>
            <a href="/dashboard" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-secondary hover:text-foreground">
              <Clock3 size={17} /> {UI_COPY[newsLang].history}
            </a>
          </div>
          {searchOpen && <div className="mt-2 px-1"><Input autoFocus value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder={UI_COPY[newsLang].searchPlaceholder} className="h-11 text-base" /></div>}
          <div className="mt-7">
            <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{UI_COPY[newsLang].specialties}</p>
            <nav className="mt-2 space-y-0.5">
              {SPECIALTIES.map(({ label, icon: Icon, prompt }) => (
                <button key={label} type="button" onClick={() => startSpecialty(prompt)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[13px] text-muted-foreground transition hover:bg-secondary hover:text-foreground">
                  <Icon size={16} className="text-gold" /> {label}
                </button>
              ))}
            </nav>
          </div>
          <div className="mt-7 border-t border-border pt-4">
            <a href="/settings" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-secondary hover:text-foreground"><Settings size={17} /> {UI_COPY[newsLang].settings}</a>
            <a href="/dashboard" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-secondary hover:text-foreground"><Home size={17} /> {UI_COPY[newsLang].account}</a>
            <a href="/faq" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-secondary hover:text-gold"><BookOpen size={16} /> {UI_COPY[newsLang].faq}</a>
            <a href={newsLang === "pt" ? "/blog/brasil" : newsLang === "en" ? "/blog/usa" : newsLang === "es" ? "/blog/espana" : newsLang === "fr" ? "/blog/france" : newsLang === "de" ? "/blog/deutschland" : "/blog/italia"} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-secondary hover:text-gold"><BookOpen size={16} /> {UI_COPY[newsLang].blog}</a>
            <Link to="/noticias" search={{ lang: newsLang }} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-secondary hover:text-foreground"><Newspaper size={16} /> {newsText[0]}</Link>
          </div>
          <div className="mt-5 rounded-xl border border-gold/20 bg-gold/5 p-3">
            <p className="text-xs font-semibold text-gold">Chequetto</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{UI_COPY[newsLang].tagline}</p>
          </div>
        </aside>

        <section className="flex min-h-[78vh] min-w-0 flex-col px-4 sm:px-6 lg:min-h-screen lg:px-8">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-black dark:text-gold">{UI_COPY[newsLang].identity}</p>
              <p className="mt-1 text-xs text-muted-foreground">Inteligência, conhecimento e praticidade em um só lugar.</p>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1.5 text-[10px] font-medium text-emerald-600 sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {UI_COPY[newsLang].online}</div>
              <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border px-1.5 py-1">
                {([{ code: "BR", label: "Brasil", lang: "pt" }, { code: "US", label: "EUA", lang: "en" }, { code: "ES", label: "Espanha", lang: "es" }, { code: "FR", label: "França", lang: "fr" }, { code: "DE", label: "Alemanha", lang: "de" }, { code: "IT", label: "Itália", lang: "it" }] as const).map(item => (
                  <button key={item.code} type="button" onClick={() => chooseCountry(item.code)} aria-label={item.label} title={item.label} aria-pressed={newsLang === item.lang} className={`rounded-md px-1 py-1 text-lg leading-none transition hover:bg-secondary ${newsLang === item.lang ? "bg-secondary" : "opacity-75"}`}>{countryFlag(item.code)}</button>
                ))}
                <div className="relative" onMouseEnter={() => setLanguageMenuOpen(true)} onMouseLeave={() => setLanguageMenuOpen(false)}>
                  <button type="button" onClick={() => setLanguageMenuOpen(v => !v)} aria-label={UI_COPY[newsLang].countries} aria-expanded={languageMenuOpen} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-foreground hover:bg-secondary"><Globe size={17}/><ChevronDown size={13}/></button>
                  {languageMenuOpen && <div className="absolute right-0 top-full z-[100] mt-2 max-h-[min(70vh,520px)] w-72 overflow-y-auto rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-xl" onMouseEnter={() => setLanguageMenuOpen(true)}>
                    <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wider">{UI_COPY[newsLang].languages}</p>
                    {([{ code: "pt" as NewsLang, flag: "🇧🇷", label: "Português" }, { code: "en" as NewsLang, flag: "🇺🇸", label: "English" }, { code: "es" as NewsLang, flag: "🇪🇸", label: "Español" }, { code: "fr" as NewsLang, flag: "🇫🇷", label: "Français" }, { code: "de" as NewsLang, flag: "🇩🇪", label: "Deutsch" }, { code: "it" as NewsLang, flag: "🇮🇹", label: "Italiano" }]).map(item => <button key={item.code} type="button" onClick={() => { chooseLang(item.code); setLanguageMenuOpen(false); }} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-secondary"><span className="text-lg">{item.flag}</span><span>{item.label}</span></button>)}
                    <div className="my-2 border-t border-border"/>
                    <p className="px-2 py-2 text-xs font-bold uppercase tracking-wider">{UI_COPY[newsLang].countries}</p>
                    {WORLD_COUNTRY_CODES.map(code => <button key={code} type="button" onClick={() => chooseCountry(code)} className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-secondary"><span className="w-7 text-center text-lg">{countryFlag(code)}</span><span>{COUNTRY_NAMES.of(code) ?? code}</span><span className="ms-auto text-[10px] text-muted-foreground">{LANGUAGE_LABELS[COUNTRY_LANGUAGE[code] ?? "en"]}</span></button>)}
                  </div>}
                </div>
              </div>
              <Button variant="ghost" size="icon" aria-label={theme === "light" ? "Ativar tema escuro" : "Ativar tema claro"} onClick={toggleTheme}>{theme === "light" ? <Moon size={17} /> : <Sun size={17} />}</Button>
              <Button variant="ghost" size="icon" aria-label={t.share} onClick={share}><Share2 size={17} /></Button>
              <Button asChild size="sm" variant="outline" className="border-black/30 text-black font-semibold hover:bg-neutral-100 dark:border-gold/50 dark:bg-gold/10 dark:text-gold dark:hover:bg-gold/20"><Link to="/auth" search={{ mode: "in" }}><LogIn size={14} className="mr-1.5" />Entrar</Link></Button>
              <Button asChild size="sm" className="hidden bg-[#0F172A] text-white hover:bg-[#1E293B] sm:inline-flex"><Link to="/auth">Criar conta</Link></Button>
            </div>
          </header>

          <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-center text-black shadow-sm dark:border-gold/30 dark:bg-gold/5 dark:text-foreground">
            <p className="text-sm font-semibold leading-relaxed text-foreground sm:text-base">{dailyPill(lang)}</p>
          </div>

          <section aria-label={newsText[0]} className="mt-3 border-y border-border py-3">
            <p className="text-sm font-bold">{newsText[1]}</p>
            {headlines.length > 0 && <ul className="mt-2 space-y-1">{headlines.map(item => <li key={item.url} className="text-sm leading-5"><Link to="/noticias" search={{ lang: newsLang }} hash={item.id} className="text-foreground hover:underline">{item.title}</Link></li>)}</ul>}
            <Link to="/noticias" search={{ lang: newsLang }} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold hover:underline">{newsText[2]} <ChevronRight size={14} /></Link>
          </section>

          <div className="flex flex-1 flex-col py-6">
            {msgs.length === 0 && (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                <div className="rounded-[28px] border border-gold/25 bg-card p-5 shadow-glow"><Logo size={76} /></div>
                <p className="mt-7 text-[10px] font-bold uppercase tracking-[0.3em] text-black dark:text-gold">{UI_COPY[newsLang].assistant}</p>
                <h1 className="mt-2 font-display text-4xl font-semibold sm:text-5xl">Chequetto AI</h1>
                <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">{lang === "pt" ? "Olá! Como posso ajudar você hoje?" : lang === "es" ? "¡Hola! ¿Cómo puedo ayudarte hoy?" : "Hello! How can I help you today?"}</p>
                <Link to="/auth" search={{ mode: "in" }} className="mt-5 inline-flex items-center gap-2 rounded-full border border-gold/30 px-4 py-2 text-xs text-gold transition hover:bg-gold/10"><LogIn size={14} /> {UI_COPY[newsLang].login}</Link>
                <div className="mt-8 flex flex-wrap justify-center gap-2">
                  {[
                    { label: UI_COPY[newsLang].idea, prompt: "Help me develop an idea." },
                    { label: UI_COPY[newsLang].learn, prompt: "I want to learn something new." },
                    { label: UI_COPY[newsLang].organize, prompt: "Help me organize my routine." },
                  ].map(({ label, prompt }) => <button key={label} type="button" onClick={() => startSpecialty(prompt)} className="rounded-full border border-border bg-card px-3 py-2 text-xs text-muted-foreground transition hover:border-gold/50 hover:text-foreground">{label}</button>)}
                </div>
              </div>
            )}
            {visibleMessages.map((m, i) => <div key={i} className={m.role === "me" ? "ms-auto mb-4 max-w-[88%] rounded-2xl rounded-br-md border border-gold/15 bg-secondary px-4 py-3 text-base leading-relaxed" : "prose-chq mb-5 max-w-[94%] text-base leading-relaxed"}>{m.text}{m.role === "chq" && <ShareActions text={m.text} />}</div>)}
            {searchOpen && searchTerm && visibleMessages.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">{UI_COPY[newsLang].noResults}</p>}
            {busy && <div className="flex gap-1 py-3 text-gold" aria-label="Chequetto está pensando"><span className="animate-pulse">✦</span><span className="animate-pulse [animation-delay:150ms]">✦</span><span className="animate-pulse [animation-delay:300ms]">✦</span></div>}
            {locked && <section className="rounded-xl border border-gold/40 bg-card p-4" role="status" aria-live="polite">
              {quotaUnavailable ? <>
                <p className="text-sm font-medium text-gold">{lang === "pt" ? "Não foi possível validar sua cota gratuita agora. Para proteger seu limite, o chat foi pausado. Tente novamente em instantes." : lang === "es" ? "No pudimos validar tu cuota gratuita. El chat se pausó para proteger tu límite. Inténtalo de nuevo más tarde." : "We couldn't validate your free quota. Chat is paused to protect your limit. Please try again shortly."}</p>
                <Button type="button" variant="outline" className="mt-3 w-full" onClick={() => window.location.reload()}>{lang === "pt" ? "Tentar novamente" : lang === "es" ? "Reintentar" : "Try again"}</Button>
              </> : <>
                <p className="text-sm font-medium text-gold">{LOCK_CARD[lang].message}</p>
                <Button asChild className="mt-3 w-full"><Link to="/auth">{LOCK_CARD[lang].button}</Link></Button>
                <p className="mt-2 text-center text-xs text-muted-foreground">{LOCK_CARD[lang].alternative}</p>
              </>}
            </section>}
            <div ref={end} />
          </div>

          <form onSubmit={send} className="sticky bottom-0 mt-auto bg-background/95 pb-5 pt-2 backdrop-blur">
            <div className="flex gap-2 rounded-2xl border border-gold/25 bg-card p-2 shadow-sm focus-within:border-gold/60">
              <Input ref={inputRef} value={draft} maxLength={2000} onChange={e => setDraft(e.target.value)} placeholder={t.say} disabled={locked || busy} className="h-12 min-h-12 border-0 bg-transparent text-base shadow-none focus-visible:ring-0" />
              <Button type="button" size="icon" onClick={toggleVoice} aria-label={recording ? UI_COPY[newsLang].stopVoice : UI_COPY[newsLang].startVoice} aria-pressed={recording} title={recording ? "Toque para parar a gravação" : "Toque para falar"} disabled={locked || busy} className={`h-12 w-12 min-h-12 min-w-12 shrink-0 rounded-xl ${recording ? "bg-red-600 text-white hover:bg-red-700 animate-pulse" : "bg-secondary text-foreground hover:bg-secondary/80"}`}>{recording ? <MicOff size={19} /> : <Mic size={19} />}</Button>
              <Button size="icon" type="submit" aria-label={UI_COPY[newsLang].send} disabled={locked || !draft.trim() || busy} className="h-12 w-12 min-h-12 min-w-12 shrink-0 rounded-xl bg-[#0F172A] text-white hover:bg-[#1E293B]"><ArrowUp size={19} /></Button>
            </div>
            {voiceError && <p role="status" className="mt-2 text-center text-xs text-destructive">{voiceError}</p>}
            {recording && <p role="status" aria-live="polite" className="mt-2 text-center text-xs font-medium text-red-600">● {lang === "pt" ? "Gravando… toque no microfone para parar." : lang === "es" ? "Grabando… toca el micrófono para detener." : "Recording… tap the microphone to stop."}</p>}
            <p className="mt-2 text-center text-[10px] text-muted-foreground">{UI_COPY[newsLang].createAccount}</p>
          </form>
        </section>

        <aside className="border-t border-border bg-card/70 px-4 py-5 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-t-0 lg:border-s lg:px-5 lg:py-6">
          <div className="flex items-center justify-between">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-black dark:text-gold">{UI_COPY[newsLang].choose}</p><h2 className="mt-1 font-display text-2xl font-semibold">{UI_COPY[newsLang].plans}</h2></div>
            <button type="button" onClick={() => setMobilePlansOpen(v => !v)} className="rounded-lg border border-border p-2 lg:hidden" aria-label="Mostrar ou ocultar planos">{mobilePlansOpen ? <X size={16} /> : <Menu size={16} />}</button>
          </div>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">{UI_COPY[newsLang].plansSub}</p>
          <div className={`mt-5 grid grid-cols-2 gap-2 lg:grid-cols-1 ${mobilePlansOpen ? "" : "max-lg:hidden"}`}>
            {PLAN_LINKS.map((plan, index) => (
              <a key={plan.name} href={plan.href} className={`group flex min-h-[54px] items-center justify-between gap-2 rounded-xl border px-3 py-3 transition hover:-translate-y-0.5 hover:border-gold/60 hover:bg-gold/5 ${plan.featured ? "border-gold/60 bg-gold/10 shadow-sm" : "border-border bg-background/70"}`}>
                <span className="flex min-w-0 items-center gap-2.5"><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${plan.featured ? "bg-gold text-background" : "bg-secondary text-gold"}`}>{index === 0 ? <Sparkles size={14} /> : index === 1 ? <Users size={14} /> : index === 2 ? <GraduationCap size={14} /> : index === 3 ? <Utensils size={14} /> : index === 4 ? <HeartPulse size={14} /> : index === 5 ? <Lightbulb size={14} /> : index === 6 ? <BriefcaseBusiness size={14} /> : <Cpu size={14} />}</span><span className="truncate text-xs font-semibold">{plan.name}</span></span>
                <ChevronRight size={15} className="shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-gold" />
              </a>
            ))}
          </div>
          <div className="mt-5 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-black shadow-sm dark:border-gold/25 dark:bg-gold/5 dark:text-foreground">
            <div className="flex items-center gap-2 text-black dark:text-gold"><Users size={16} /><p className="text-sm font-semibold">{UI_COPY[newsLang].affiliates}</p></div>
            <p className="mt-1.5 text-[11px] leading-5 text-neutral-700 dark:text-muted-foreground">{UI_COPY[newsLang].affiliatesSub}</p>
            <a href="https://wa.me/5528999038527" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-black hover:underline dark:text-gold"><MessageCircle size={14} /> {UI_COPY[newsLang].contact}</a>
          </div>
          <nav aria-label="Conteúdo e ajuda" className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 border-t border-border pt-4 text-[11px] text-muted-foreground">
            <a href="/faq" className="transition hover:text-gold">{UI_COPY[newsLang].faq}</a>
            <a href={newsLang === "pt" ? "/blog/brasil" : newsLang === "en" ? "/blog/usa" : newsLang === "es" ? "/blog/espana" : newsLang === "fr" ? "/blog/france" : newsLang === "de" ? "/blog/deutschland" : "/blog/italia"} className="transition hover:text-gold">{UI_COPY[newsLang].blog}</a>
            <Link to="/noticias" search={{ lang: newsLang }} className="transition hover:text-foreground">{newsText[0]}</Link>
          </nav>
          <p className="mt-4 text-center text-[10px] leading-4 text-muted-foreground">{UI_COPY[newsLang].footer}</p>
        </aside>
      </div>
    </main>
  );
}
