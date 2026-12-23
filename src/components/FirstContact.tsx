import { Link } from "@tanstack/react-router";
import {
  ArrowUp, BookOpen, BriefcaseBusiness, Building2, ChevronDown, ChevronRight, Clock3, GraduationCap,
  Home, Lightbulb, LogIn, Menu, Moon, Search, Settings, Share2, Sparkles, Scale, PencilLine, Star,
  Sun, Users, X, MessageCircle, Globe, Cpu, HeartPulse, Mic, MicOff, Newspaper, Film, Paperclip, UserRound, Volume2, Pause,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/Logo";
import { ShareActions } from "@/components/ShareActions";
import { supabase } from "@/integrations/supabase/client";
import { dailyPill, pickLang, soulText, type Lang } from "@/lib/soul-engine";
import { useI18n } from "@/lib/i18n";
import { readEditorialNews } from "@/lib/news.functions";
import type { NewsLang, EditorialItem } from "@/lib/news.server";

type Msg = { role: "me" | "chq"; text: string };
const PLAN_LINKS = [
  { name: "Grátis", href: "/plans" },
  { name: "Mensal", href: "/plans" },
  { name: "Trimestral", href: "/plans", featured: true },
  { name: "Anual", href: "/plans" },
];

const PILLAR_COPY: Record<NewsLang, Array<{ label: string; description: string; prompt: string; icon: typeof Cpu; featured?: boolean }>> = {
  pt: [
    { label: "Programação", description: "Código, desenvolvimento e automações.", prompt: "Quero apoio técnico em programação, desenvolvimento de software, código ou automações.", icon: Cpu },
    { label: "Estudante", description: "Estudos acadêmicos, concursos e aprendizagem.", prompt: "Quero apoio para estudar, preparar-me para concursos e aprender com eficiência.", icon: GraduationCap },
    { label: "Profissões", description: "Produtividade para profissionais e autônomos.", prompt: "Quero melhorar minha produtividade e organizar meu trabalho profissional.", icon: BriefcaseBusiness },
    { label: "Empresas", description: "Processos, propostas e redução de custos.", prompt: "Quero identificar oportunidades de automação, melhorar processos e reduzir custos na minha empresa.", icon: Building2 },
    { label: "Cursos", description: "Formação prática para avançar.", prompt: "Quero conhecer cursos e trilhas práticas de formação.", icon: BookOpen, featured: true },
  ],
  en: [
    { label: "Programming", description: "Code, development and automation.", prompt: "I want technical support with programming, software development, code or automation.", icon: Cpu },
    { label: "Students", description: "Academic study, exams and learning.", prompt: "I want help with academic study, exam preparation and effective learning.", icon: GraduationCap },
    { label: "Professional", description: "Productivity for independent professionals.", prompt: "I want to improve productivity and organize my professional work.", icon: BriefcaseBusiness },
    { label: "Business", description: "Processes, proposals and cost reduction.", prompt: "I want to automate business routines, improve processes and reduce costs.", icon: Building2 },
    { label: "Courses", description: "Practical training to move forward.", prompt: "I want to explore practical courses and training paths.", icon: BookOpen, featured: true },
  ],
  es: [
    { label: "Programación", description: "Código, desarrollo y automatización.", prompt: "Quiero apoyo técnico en programación, desarrollo de software, código o automatización.", icon: Cpu },
    { label: "Estudiantes", description: "Estudios académicos, oposiciones y aprendizaje.", prompt: "Quiero apoyo para estudiar, preparar exámenes y aprender con eficacia.", icon: GraduationCap },
    { label: "Profesiones", description: "Productividad para profesionales independientes.", prompt: "Quiero mejorar mi productividad y organizar mi trabajo profesional.", icon: BriefcaseBusiness },
    { label: "Empresas", description: "Procesos, propuestas y reducción de costes.", prompt: "Quiero automatizar rutinas empresariales, mejorar procesos y reducir costes.", icon: Building2 },
    { label: "Cursos", description: "Formación práctica para avanzar.", prompt: "Quiero conocer cursos y rutas prácticas de formación.", icon: BookOpen, featured: true },
  ],
  fr: [
    { label: "Programmation", description: "Code, développement et automatisation.", prompt: "Je souhaite une assistance technique en programmation, développement logiciel, code ou automatisation.", icon: Cpu },
    { label: "Étudiants", description: "Études, concours et apprentissage.", prompt: "Je souhaite de l'aide pour mes études, mes examens et mon apprentissage.", icon: GraduationCap },
    { label: "Professions", description: "Productivité des professionnels indépendants.", prompt: "Je souhaite améliorer ma productivité et organiser mon activité professionnelle.", icon: BriefcaseBusiness },
    { label: "Entreprises", description: "Processus, propositions et réduction des coûts.", prompt: "Je souhaite automatiser les routines de mon entreprise et réduire les coûts.", icon: Building2 },
    { label: "Cours", description: "Formation pratique pour progresser.", prompt: "Je souhaite découvrir des cours et des parcours de formation pratiques.", icon: BookOpen, featured: true },
  ],
  de: [
    { label: "Programmierung", description: "Code, Entwicklung und Automatisierung.", prompt: "Ich möchte technische Unterstützung bei Programmierung, Softwareentwicklung, Code oder Automatisierung.", icon: Cpu },
    { label: "Studierende", description: "Studium, Prüfungen und effizientes Lernen.", prompt: "Ich möchte Unterstützung beim Lernen, Studium und bei Prüfungsvorbereitungen.", icon: GraduationCap },
    { label: "Berufe", description: "Produktivität für Selbstständige und Fachkräfte.", prompt: "Ich möchte meine Produktivität verbessern und meine berufliche Arbeit organisieren.", icon: BriefcaseBusiness },
    { label: "Unternehmen", description: "Prozesse, Angebote und Kostensenkung.", prompt: "Ich möchte Geschäftsabläufe automatisieren, Prozesse verbessern und Kosten senken.", icon: Building2 },
    { label: "Kurse", description: "Praxisnahe Weiterbildung.", prompt: "Ich möchte praktische Kurse und Weiterbildungswege entdecken.", icon: BookOpen, featured: true },
  ],
  it: [
    { label: "Programmazione", description: "Codice, sviluppo e automazioni.", prompt: "Desidero supporto tecnico per programmazione, sviluppo software, codice o automazioni.", icon: Cpu },
    { label: "Studenti", description: "Studio, concorsi e apprendimento.", prompt: "Desidero aiuto per studiare, preparare esami e imparare in modo efficace.", icon: GraduationCap },
    { label: "Professioni", description: "Produttività per professionisti e autonomi.", prompt: "Desidero migliorare la produttività e organizzare il mio lavoro professionale.", icon: BriefcaseBusiness },
    { label: "Imprese", description: "Processi, proposte e riduzione dei costi.", prompt: "Desidero automatizzare le attività aziendali, migliorare i processi e ridurre i costi.", icon: Building2 },
    { label: "Corsi", description: "Formazione pratica per crescere.", prompt: "Desidero conoscere corsi e percorsi pratici di formazione.", icon: BookOpen, featured: true },
  ],
};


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

export function FirstContact({ edition, defaultTheme }: { edition?: NewsLang; defaultTheme?: "light" | "dark" } = {}) {
  const { setLang: setAppLanguage } = useI18n();
  const [lang, setLang] = useState<Lang>("pt");
  const [newsLang, setNewsLang] = useState<NewsLang>("pt");
  const [headlines, setHeadlines] = useState<EditorialItem[]>([]);
  const [draft, setDraft] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [recording, setRecording] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [loadingSpeechIndex, setLoadingSpeechIndex] = useState<number | null>(null);
  const [speechError, setSpeechError] = useState("");
  const recognitionRef = useRef<any>(null);
  const speechAudioRef = useRef<HTMLAudioElement | null>(null);
  const speechUrlRef = useRef<string | null>(null);
  const speechIndexRef = useRef<number | null>(null);
  const shouldRecordRef = useRef(false);
  const voiceBaseRef = useRef("");
  const voiceFinalRef = useRef("");
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [quotaUnavailable, setQuotaUnavailable] = useState(false);
  const [planLimit, setPlanLimit] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [mobilePlansOpen, setMobilePlansOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(defaultTheme ?? "dark");
  const end = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    const applySession = (session: import("@supabase/supabase-js").Session | null) => {
      if (active) setSignedIn(Boolean(session?.user && !session.user.is_anonymous));
    };
    void supabase.auth.getSession().then(({ data }) => applySession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => applySession(session));
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("chq-lang");
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const geo = /Sao_Paulo|Fortaleza|Recife|Bahia|Manaus|Belem|Cuiaba|Lisbon|Luanda|Maputo/.test(tz) ? "pt" : /Madrid|Mexico|Bogota|Lima|Santiago|Buenos_Aires|Caracas|Montevideo|Asuncion|La_Paz|Guayaquil/.test(tz) ? "es" : undefined;
    const detected = saved === "pt" || saved === "es" || saved === "en" || saved === "fr" || saved === "de" || saved === "it" ? saved : "pt";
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
    const nextTheme = savedTheme === "light" || savedTheme === "dark" ? savedTheme : (defaultTheme ?? "dark");
    setTheme(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    document.documentElement.lang = requestedEdition;
    setReady(true);
  }, [setAppLanguage, edition]);

  useEffect(() => {
    if (!ready) return;
    try { const saved = sessionStorage.getItem("chq-guest-transcript"); if (saved) { const parsed = JSON.parse(saved) as Msg[]; if (Array.isArray(parsed)) setMsgs(parsed.filter(m => (m.role === "me" || m.role === "chq") && typeof m.text === "string").slice(-24)); sessionStorage.removeItem("chq-guest-transcript"); } } catch { sessionStorage.removeItem("chq-guest-transcript"); }
  }, [ready]);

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
    speechAudioRef.current?.pause();
    window.speechSynthesis?.cancel();
    if (speechUrlRef.current) URL.revokeObjectURL(speechUrlRef.current);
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

  async function toggleClaraSpeech(text: string, index: number) {
    setSpeechError("");
    const currentAudio = speechAudioRef.current;
    if (speechIndexRef.current === index && !currentAudio && "speechSynthesis" in window) {
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      else window.speechSynthesis.pause();
      setSpeakingIndex(index);
      return;
    }
    if (speechIndexRef.current === index && currentAudio) {
      if (currentAudio.paused) {
        try { await currentAudio.play(); setSpeakingIndex(index); }
        catch { setSpeechError("Não foi possível retomar o áudio. Tente novamente."); }
      } else {
        currentAudio.pause();
        setSpeakingIndex(null);
      }
      return;
    }

    currentAudio?.pause();
    window.speechSynthesis?.cancel();
    if (speechUrlRef.current) URL.revokeObjectURL(speechUrlRef.current);
    speechAudioRef.current = null;
    speechUrlRef.current = null;
    speechIndexRef.current = null;
    setSpeakingIndex(null);
    setLoadingSpeechIndex(index);
    try {
      const response = await fetch("/api/videos/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 10000) }),
      });
      if (!response.ok) throw new Error("Não foi possível gerar o áudio da Clara.");
      const provider = response.headers.get("X-TTS-Provider") ?? "";
      if (!provider.includes("Microsoft Azure Neural")) {
        throw new Error("A voz neural Francisca está indisponível. Verifique AZURE_SPEECH_KEY e AZURE_SPEECH_REGION na Vercel.");
      }
      const url = URL.createObjectURL(await response.blob());
      const audio = new Audio(url);
      speechAudioRef.current = audio;
      speechUrlRef.current = url;
      speechIndexRef.current = index;
      audio.onended = () => {
        if (speechUrlRef.current === url) {
          URL.revokeObjectURL(url);
          speechUrlRef.current = null;
          speechAudioRef.current = null;
          speechIndexRef.current = null;
          setSpeakingIndex(null);
        }
      };
      audio.onerror = () => {
        if (speechUrlRef.current === url) {
          URL.revokeObjectURL(url);
          speechUrlRef.current = null;
          speechAudioRef.current = null;
          speechIndexRef.current = null;
          setSpeakingIndex(null);
          setSpeechError("O áudio não pôde ser reproduzido neste dispositivo.");
        }
      };
      await audio.play();
      setSpeakingIndex(index);
    } catch (error) {
      // Sem a chave Azure, a Clara continua falando pela voz disponível no próprio aparelho.
      if ("speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined") {
        try {
          const synthesis = window.speechSynthesis;
          const utterance = new SpeechSynthesisUtterance(text.slice(0, 10000));
          utterance.lang = "pt-BR";
          utterance.rate = 0.95;
          const voices = synthesis.getVoices();
          const portuguese = voices.filter(voice => /^pt-BR$/i.test(voice.lang));
          const preferred = portuguese.find(voice => /francisca|luciana|maria|google/i.test(voice.name));
          if (preferred || portuguese[0]) utterance.voice = preferred ?? portuguese[0];
          utterance.onend = () => {
            if (speechIndexRef.current === index) {
              speechIndexRef.current = null;
              setSpeakingIndex(null);
            }
          };
          utterance.onerror = () => {
            if (speechIndexRef.current === index) {
              speechIndexRef.current = null;
              setSpeakingIndex(null);
              setSpeechError("Não foi possível reproduzir a voz neste aparelho.");
            }
          };
          speechIndexRef.current = index;
          synthesis.speak(utterance);
          setSpeakingIndex(index);
        } catch {
          setSpeechError(error instanceof Error ? error.message : "Falha ao reproduzir a voz da Clara.");
        }
      } else {
        setSpeechError("Este aparelho não oferece reprodução de voz neste navegador.");
      }
    } finally {
      setLoadingSpeechIndex(null);
    }
  }

  const t = soulText(lang);
  const visibleMessages = useMemo(() => {
    const term = searchTerm.trim().toLocaleLowerCase();
    return term ? msgs.filter((m) => m.text.toLocaleLowerCase().includes(term)) : msgs;
  }, [msgs, searchTerm]);

  async function ask(history: Msg[]): Promise<{ text: string; locked: boolean; unavailable?: boolean; planLimit?: boolean }> {
    setBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const session = sessionData.session;
      if (session) {
        const latest = [...history].reverse().find(m => m.role === "me")?.text ?? "";
        const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ message: latest, language: newsLang }) });
        if (res.status === 402) return { text: "", locked: true, planLimit: true };
        if (!res.ok) return { text: "", locked: true, unavailable: true };
        const remainingHeader = res.headers.get("X-Chequetto-Remaining");
        const remaining = remainingHeader === null ? Number.NaN : Number(remainingHeader);
        const answer = await res.text();
        return { text: answer, locked: Number.isFinite(remaining) && remaining === 0, planLimit: Number.isFinite(remaining) && remaining === 0 };
      }
      const res = await fetch("/api/public/guest-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang: newsLang, messages: history.map(m => ({ role: m.role === "me" ? "user" : "assistant", content: m.text })).slice(-12) }) });
      const j = await res.json().catch(() => ({}));
      if (res.status === 402) return { text: "", locked: true, planLimit: true };
      if (!res.ok) return { text: "", locked: true, unavailable: true };
      const reached = j.limitReached === true || (typeof j.remaining === "number" && j.remaining <= 0);
      return { text: typeof j.text === "string" ? j.text : "", locked: reached, planLimit: reached };
    } catch { return { text: "", locked: true, unavailable: true }; }
    finally { setBusy(false); }
  }

  function selectAttachment(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    setFileError("");
    if (!file) return;
    const maxBytes = 25 * 1024 * 1024;
    if (file.size > maxBytes) { setSelectedFile(null); setFileError("O arquivo ultrapassa o limite de 25 MB."); return; }
    setSelectedFile(file);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy || locked) return;
    let text = draft.trim().slice(0, 2000);
    const file = selectedFile;
    if (!text && !file) return;
    if (file) {
      const textLike = /\.(txt|md|csv|json|xml)$/i.test(file.name) || file.type.startsWith("text/");
      if (textLike && file.size <= 2 * 1024 * 1024) {
        const extracted = await file.text().catch(() => "");
        text = [text, "Conteúdo do arquivo " + file.name + ":\n" + extracted.slice(0, 3000)].filter(Boolean).join("\n\n");
      } else {
        text = [text, "Arquivo selecionado: " + file.name + " (" + (file.type || "tipo não identificado") + ", " + (file.size / 1024 / 1024).toFixed(1) + " MB). O conteúdo binário não é transmitido por esta versão do chat; peça ao usuário uma descrição ou um link acessível."].filter(Boolean).join("\n\n");
      }
    }
    setDraft(""); setSelectedFile(null); setFileError("");
    text = text.slice(0, 4800);
    const next = [...msgs, { role: "me" as const, text }];
    setMsgs(next);
    try { sessionStorage.setItem("chq-guest-transcript", JSON.stringify(next)); } catch { /* storage quota */ }
    const result = await ask(next);
    const completed = result.text ? [...next, { role: "chq" as const, text: result.text }] : next;
    setMsgs(completed);
    try { sessionStorage.setItem("chq-guest-transcript", JSON.stringify(completed)); } catch { /* storage quota */ }
    if (result.planLimit) setPlanLimit(true);
    if (result.locked) setLocked(true);
    if (result.unavailable) setQuotaUnavailable(true);
  }

  function newChat() {
    setMsgs([]);
    setDraft("");
    setSelectedFile(null);
    setFileError("");
    setLocked(false);
    setQuotaUnavailable(false);
    setPlanLimit(false);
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

  if (!ready) return <div className="chequetto-app flex min-h-screen items-center justify-center"><Logo size={48} /></div>;

  return (
    <main className="chequetto-app">
      <header className="chequetto-topbar">
        <div className="chequetto-topbar-left">
          <button type="button" className="chequetto-mobile-menu" onClick={() => setMobileMenuOpen(v => !v)} aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}>{mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}</button>
          <a href="/" className="chequetto-brand" aria-label="Chequetto AI — início">
            <Logo size={38} />
            <span><strong>IA CHEQUETTO</strong><small><i className="chequetto-status-dot" /> ONLINE</small></span>
          </a>
        </div>
        <div className="chequetto-header-actions">
          <Link to="/auth" search={{ mode: "in" }}>Entrar</Link>
          <Link to="/auth" search={{ mode: "up" }} className="chequetto-create-account">Criar conta</Link>
          <Link to="/settings" aria-label="Perfil" className="chequetto-profile"><UserRound size={19} /></Link>
        </div>
      </header>
      <div className="chequetto-shell">
        {mobileMenuOpen && <button type="button" className="chequetto-drawer-scrim" onClick={() => setMobileMenuOpen(false)} aria-label="Fechar menu" />}
        <aside className={`chequetto-sidebar ${mobileMenuOpen ? "is-open" : ""}`}>
          <Button onClick={() => { newChat(); setMobileMenuOpen(false); }} className="chequetto-new-chat">
            <Sparkles size={17} /> + Nova conversa
          </Button>
          <nav className="chequetto-side-nav" aria-label="Navegação principal">
            <button type="button" onClick={() => { setSearchOpen(v => !v); setSearchTerm(""); setMobileMenuOpen(false); }}>
              <Search size={17} /> Pesquisar
            </button>
            <a href="/dashboard" onClick={() => setMobileMenuOpen(false)}><Clock3 size={17} /> Histórico de Estudos</a>
            <a href="/settings" onClick={() => setMobileMenuOpen(false)}><Settings size={17} /> Configurações</a>
          </nav>
          <div className="chequetto-institutional">
            <span>INSTITUCIONAL</span>
            <a href="/sobre" onClick={() => setMobileMenuOpen(false)}>Sobre</a>
            <a href="/faq" onClick={() => setMobileMenuOpen(false)}>Como funciona</a>
            <a href="/faq" onClick={() => setMobileMenuOpen(false)}>Perguntas frequentes</a>
            <a href="/termos" onClick={() => setMobileMenuOpen(false)}>Termos</a>
          </div>
          {searchOpen && <div className="chequetto-search"><Input autoFocus value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Pesquisar nesta conversa..." /></div>}
          <div className="chequetto-sidebar-offer">
            <strong>Teste 7 dias grátis</strong>
            <p>Acesso ilimitado · R$ 39,90/mês</p>
            <Link to="/plans">Conhecer assinatura <ChevronRight size={15} /></Link>
          </div>
          <div className="chequetto-sidebar-foot">
            <strong>CHEQUETTO AI</strong>
            <span><i className="chequetto-status-dot" /> Sistema Online</span>
          </div>
        </aside>

        <section className="chequetto-workspace">
          <div className="chequetto-banner">
            <div className="chequetto-banner-emblem" aria-hidden="true"><Scale size={30} strokeWidth={1.6} /></div>
            <div className="chequetto-banner-copy">
              <strong>CENTRAL OFICIAL: CONCURSO PÚBLICO &amp; ENEM</strong>
              <span className="chequetto-proof"><Star size={12} fill="currentColor" /> PREPARAÇÃO COM MÉTODO E ACOMPANHAMENTO</span>
            </div>
            <Link to="/plans" className="chequetto-banner-cta">ASSINAR · R$ 39,90/MÊS <small>(7 dias grátis)</small></Link>
          </div>

          <div className="chequetto-content">
            <section className="chequetto-clara-hero" aria-label="Tutora Clara e Canal Comercial">
              <div className="chequetto-clara-avatar-box">
                <img
                  src="/images/clara%20profesora.jpeg"
                  alt="Clara — Tutora Oficial Chequetto"
                  className="chequetto-clara-img"
                />
                <span className="chequetto-clara-online-pill">
                  <i className="chequetto-status-dot" /> ONLINE
                </span>
              </div>
              <div className="chequetto-clara-text">
                <span className="chequetto-clara-tag">SUA TUTORA DE IA</span>
                <h2>Eu sou a Clara, sua tutora</h2>
                <p>O edital é o nosso mapa e a aprovação é o seu destino. Estudo focado para ENEM e Concursos.</p>
              </div>
              <div className="chequetto-clara-b2b">
                <span className="chequetto-b2b-label">SETOR COMERCIAL</span>
                <strong>Planos para escolas e cursinhos</strong>
                <p>Condições especiais para turmas com maior número de alunos.</p>
                <a href="https://wa.me/5528999038527?text=Ol%C3%A1%2C%20Sandro%21%20Gostaria%20de%20falar%20com%20o%20setor%20comercial%20sobre%20planos%20da%20tutora%20Clara%20para%20escolas%20e%20cursinhos." target="_blank" rel="noopener noreferrer" className="chequetto-b2b-whatsapp-link">Falar no WhatsApp</a>
              </div>
            </section>
            <section className="chequetto-hero">
              {msgs.length === 0 && <div className="chequetto-hero-logo"><Logo size={126} /></div>}
              <p>SEU ASSISTENTE INTELIGENTE PARA CONCURSOS &amp; ENEM</p>
              <h1>Chequetto AI</h1>
              <h2>O edital é o nosso mapa. A aprovação é o seu destino.</h2>
              <div className="chequetto-mode-row">
                <button type="button" onClick={() => startSpecialty("Quero me preparar para um concurso público. Primeiro, pergunte qual é o concurso, órgão, cargo, banca, edital e data da prova. Depois, monte meu plano de estudos.")}>
                  <BriefcaseBusiness size={17} /> MODO CONCURSO PÚBLICO
                </button>
                <button type="button" onClick={() => startSpecialty("Quero me preparar para o ENEM. Faça um diagnóstico inicial e monte meu plano de estudos nas cinco áreas, incluindo redação.")}>
                  <GraduationCap size={17} /> MODO ENEM &amp; REDAÇÃO
                </button>
              </div>
            </section>

            <section className="chequetto-quick-section" aria-label="Atalhos de estudo">
              <div className="chequetto-quick-heading">
                <span>COMECE A ESTUDAR</span>
                <small>Escolha uma atividade ou escreva sua dúvida.</small>
              </div>
              <div className="chequetto-cards-grid">
                <button type="button" className="chequetto-card" onClick={() => startSpecialty("Quero resolver questões de concurso. Pergunte a banca e a matéria, apresente uma questão por vez e espere minha resposta antes de corrigir.")}>
                  <span className="chequetto-card-icon"><Scale size={20} /></span><span><strong className="desktop-label">Questões de Concurso</strong><strong className="mobile-label">Questões</strong><small>Pratique e entenda seus erros</small></span><ChevronRight size={16} />
                </button>
                <button type="button" className="chequetto-card" onClick={() => startSpecialty("Quero praticar redação ENEM. Proponha um tema, espere meu texto e depois corrija pelas cinco competências oficiais, explicando cada nota estimada.")}>
                  <span className="chequetto-card-icon"><PencilLine size={20} /></span><span><strong className="desktop-label">Redação ENEM</strong><strong className="mobile-label">Redação</strong><small>Treino e correção orientativa</small></span><ChevronRight size={16} />
                </button>
                <button type="button" className="chequetto-card" onClick={() => startSpecialty("Vou enviar ou informar um edital. Ajude a organizar o conteúdo programático em tópicos, identificar requisitos e montar um cronograma.")}>
                  <span className="chequetto-card-icon"><BookOpen size={20} /></span><span><strong className="desktop-label">Resumos de Editais</strong><strong className="mobile-label">Editais</strong><small>Organize o conteúdo do edital</small></span><ChevronRight size={16} />
                </button>
                <button type="button" className="chequetto-card" onClick={() => startSpecialty("Prepare um simulado expresso de acordo com meu objetivo, nível e banca. Faça uma questão por vez e só mostre o gabarito depois da minha resposta.")}>
                  <span className="chequetto-card-icon"><Clock3 size={20} /></span><span><strong className="desktop-label">Simulado Expresso</strong><strong className="mobile-label">Simulado</strong><small>Teste seu conhecimento</small></span><ChevronRight size={16} />
                </button>
              </div>
            </section>

            <div className="chequetto-conversation-layout">
              <div className="chequetto-conversation-main">
                <div className="chequetto-chat-area">
                  {msgs.length === 0 && (
                    <div className="chequetto-empty-state">
                      <div className="chequetto-empty-mark"><Logo size={58} /></div>
                      <strong>Eu sou a Clara, sua tutora.</strong>
                      <p>Conte qual prova você quer conquistar. Vou ajudar a organizar seus estudos e acompanhar você passo a passo.</p>
                    </div>
                  )}
                  {visibleMessages.map((m, i) => m.role === "me" ? <div key={i} className="chequetto-message-user">{m.text}</div> : <div key={i} className="chequetto-message-assistant"><div>{m.text}</div><button type="button" onClick={() => void toggleClaraSpeech(m.text, i)} disabled={loadingSpeechIndex === i} aria-label={speakingIndex === i ? "Pausar explicação da Clara" : "Ouvir explicação da Clara"} title={speakingIndex === i ? "Pausar explicação" : "Ouvir explicação"} className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-full border border-current/20 px-3 py-1.5 text-xs font-medium opacity-85 transition hover:opacity-100 disabled:opacity-50">{speakingIndex === i ? <Pause size={15} /> : <Volume2 size={16} />}{loadingSpeechIndex === i ? "Preparando áudio…" : speakingIndex === i ? "Pausar áudio" : "Ouvir explicação"}</button></div>)}
                  {searchOpen && searchTerm && visibleMessages.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma mensagem desta conversa corresponde à busca.</p>}
                  {busy && <div className="chequetto-thinking" aria-label="Chequetto está pensando"><span>✦</span><span>✦</span><span>✦</span></div>}
                  {locked && <section className="chequetto-chat-notice" role="status" aria-live="polite">
                    {planLimit ? <>
                      <p>Você atingiu sua cota gratuita de hoje. Conheça o acesso completo à Professora Clara.</p>
                      <div className="mt-3 flex flex-wrap gap-2"><Button asChild><Link to="/plans">Ver assinatura</Link></Button><Button type="button" variant="outline" onClick={() => { setLocked(false); setPlanLimit(false); }}>Voltar amanhã</Button></div>
                    </> : quotaUnavailable ? <>
                      <p>{lang === "pt" ? "Não foi possível validar sua cota gratuita agora. Tente novamente em instantes." : lang === "es" ? "No pudimos validar tu cuota gratuita. Inténtalo de nuevo más tarde." : "We couldn't validate your free quota. Please try again shortly."}</p>
                      <Button type="button" variant="outline" className="mt-3" onClick={() => window.location.reload()}>Tentar novamente</Button>
                    </> : <>
                      <p>Crie sua conta grátis para continuar sua preparação.</p>
                      <div className="mt-3 flex flex-wrap gap-2"><Button asChild><Link to="/auth" search={{ mode: "up" } as never}>Criar conta</Link></Button><Button asChild variant="outline"><Link to="/auth" search={{ mode: "in" }}>Entrar</Link></Button></div>
                    </>}
                  </section>}
                  <div ref={end} />
                </div>

                <ShareActions messages={msgs.map(m => ({ role: m.role === "me" ? "user" : "assistant", content: m.text }))} />
                <form onSubmit={send} className="chequetto-input-bar">
                  {selectedFile && <div className="chequetto-attachment"><span>📎 {selectedFile.name} · {(selectedFile.size / 1024 / 1024).toFixed(1)} MB</span><button type="button" onClick={() => setSelectedFile(null)} aria-label="Remover anexo"><X size={15}/></button></div>}
                  {fileError && <p role="alert" className="mb-2 text-xs text-destructive">{fileError}</p>}
                  <div className="chequetto-input-row">
                    <input ref={fileInputRef} type="file" className="hidden" onChange={selectAttachment} accept="image/*,video/*,.pdf,.txt,.md,.csv,.json,.doc,.docx,.xls,.xlsx" />
                    <Button type="button" size="icon" variant="ghost" onClick={() => fileInputRef.current?.click()} aria-label="Anexar arquivo" title="Anexar arquivo" disabled={locked || busy}><Paperclip size={19}/></Button>
                    <Input ref={inputRef} value={draft} maxLength={2000} onChange={e => setDraft(e.target.value)} placeholder="Digite sua dúvida sobre concurso, ENEM, banca ou edital..." disabled={locked || busy} />
                    <Button type="button" size="icon" onClick={toggleVoice} aria-label={recording ? "Parar gravação de voz" : "Começar gravação de voz"} aria-pressed={recording} title={recording ? "Toque para parar a gravação" : "Toque para falar"} disabled={locked || busy} className={recording ? "chequetto-mic is-recording" : "chequetto-mic"}>{recording ? <MicOff size={19} /> : <Mic size={19} />}</Button>
                    <Button size="icon" type="submit" aria-label="Enviar mensagem" disabled={locked || (!draft.trim() && !selectedFile) || busy} className="chequetto-send-btn"><ArrowUp size={20} /></Button>
                  </div>
                  {voiceError && <p role="status" className="mt-2 text-center text-xs text-destructive">{voiceError}</p>}
                  {speechError && <p role="status" className="mt-2 text-center text-xs text-destructive">{speechError}</p>}
                  {recording && <p role="status" aria-live="polite" className="mt-2 text-center text-xs font-medium text-red-600">● {lang === "pt" ? "Gravando… toque no microfone para parar." : lang === "es" ? "Grabando… toca el micrófono para detener." : "Recording… tap the microphone to stop."}</p>}
                </form>
                <footer className="chequetto-footer">7 dias de teste gratuito · Cancele quando quiser · Sem compromisso</footer>
              </div>

            </div>
          </div>
        </section>
        <aside className="chequetto-pareto-rail" aria-label="Método Pareto 80/20">
          <Link to="/plans" className="chequetto-pareto-link" aria-label="Conhecer o método Pareto 80/20 e assinar">
            <img
              src="/images/1798036215685.jpg"
              alt="Chequetto Super Cérebro IA — Pareto 80/20: estude o que realmente importa"
              className="chequetto-pareto-img"
            />
          </Link>
          <Link to="/plans" className="chequetto-pareto-link" aria-label="Chequetto Vestibular: ENEM, Fuvest, Unicamp e Vestibulares">
            <img
              src="/images/1798037927342.jpg"
              alt="Chequetto Vestibular — Sua vaga começa com uma boa preparação! ENEM, Fuvest, Unicamp e Vestibulares"
              className="chequetto-vestibular-img"
            />
          </Link>
        </aside>
      </div>
    </main>
  );
}
