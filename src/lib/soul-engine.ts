// Chequetto Soul engine: offline, warm replies without AI. Not a clinical assessment.
export type Lang = "en" | "pt" | "es" | "fr" | "de" | "it";
export type Mood = "sad" | "anxious" | "happy" | "grateful" | "tired" | "neutral";

export function pickLang(code?: string): Lang {
  const c = (code ?? (typeof navigator !== "undefined" ? navigator.language : "en")).slice(0, 2);
  return c === "pt" || c === "es" || c === "fr" || c === "de" || c === "it" ? c : "en";
}

const cues: Record<Exclude<Mood, "neutral">, RegExp> = {
  sad: /\b(sad|alone|lonely|cry|triste|sozinh|chorar|chorando|sola|solo|llorar|deprimid)/i,
  anxious: /\b(anxious|worried|afraid|stress|ansios|preocupad|medo|estress|nervos|miedo)/i,
  tired: /\b(tired|exhausted|cansad|exaust|agotad)/i,
  happy: /\b(happy|great|won|feliz|alegre|consegui|venci|incr[ií]vel|logr[eé])/i,
  grateful: /\b(thank|grateful|obrigad|grat[oaiu]|gracias|agradec)/i,
};
const crisis = /\b(suicid|kill myself|me matar|morrer|quero sumir|matarme)/i;

export function detectMood(text: string): Mood {
  for (const [m, re] of Object.entries(cues)) if (re.test(text)) return m as Mood;
  return "neutral";
}

const T = {
  en: {
    hello: (n: string) => `${n}, what a beautiful name. I'm Chequetto, and I'm really glad you're here. How is your heart today?`,
    sad: (n: string) => `${n}, I'm sorry it feels heavy right now. You don't have to carry it alone here — tell me what happened, at your pace.`,
    anxious: (n: string) => `Let's breathe together for a second, ${n}: in for 4, hold 4, out for 6. Now, what's the one thing worrying you most?`,
    tired: (n: string) => `You've been giving a lot, ${n}. Rest is part of the journey. What could you let go of today?`,
    happy: (n: string) => `That's wonderful, ${n}! 🎉 I love hearing this. What made it possible?`,
    grateful: (n: string) => `Gratitude looks good on you, ${n}. Thank you for sharing it with me. What else is going well?`,
    neutral: (n: string) => `I'm listening, ${n}. Tell me a little more — what would make today feel lighter or better?`,
    crisis: (n: string) => `${n}, thank you for telling me. Your life matters. Please contact someone you trust or your local emergency number right now — in Brazil, CVV 188; in the US, 988. I'm still here with you.`,
    pills: ["Name one small thing that went right today.", "Someone is better because you exist.", "Progress, not perfection.", "Your calm is a superpower.", "Be as kind to yourself as you are to others."],
    ask: "What should I call you?", askSub: "Your name and age. Nothing else.", age: "Age", start: "Meet Chequetto", pill: "Gratitude pill of the day", save: "Save our conversations", say: "Write to Chequetto…", share: "Share with a friend", shareText: "I met Chequetto — a warm companion for clearer days.", note: "Create a free account to save our conversations.",
  },
  pt: {
    hello: (n: string) => `${n}, que nome bonito. Eu sou o Chequetto e estou muito feliz por você estar aqui. Como está seu coração hoje?`,
    sad: (n: string) => `${n}, sinto muito que esteja pesado agora. Aqui você não precisa carregar isso sozinho — me conta o que aconteceu, no seu ritmo.`,
    anxious: (n: string) => `Vamos respirar juntos, ${n}: inspire em 4, segure 4, solte em 6. Agora, qual é a coisa que mais te preocupa?`,
    tired: (n: string) => `Você tem se doado muito, ${n}. Descansar faz parte do caminho. Do que você pode se libertar hoje?`,
    happy: (n: string) => `Que maravilha, ${n}! 🎉 Adoro ouvir isso. O que fez isso acontecer?`,
    grateful: (n: string) => `A gratidão combina com você, ${n}. Obrigado por dividir comigo. O que mais está indo bem?`,
    neutral: (n: string) => `Estou te ouvindo, ${n}. Me conta um pouco mais — o que deixaria seu dia mais leve?`,
    crisis: (n: string) => `${n}, obrigado por me contar. Sua vida importa. Fale agora com alguém de confiança ou ligue para o CVV no 188 (24h, gratuito). Eu continuo aqui com você.`,
    pills: ["Diga uma pequena coisa que deu certo hoje.", "Alguém está melhor porque você existe.", "Progresso, não perfeição.", "Sua calma é um superpoder.", "Seja gentil consigo como é com os outros."],
    ask: "Como você se chama?", askSub: "Seu nome e sua idade. Mais nada.", age: "Idade", start: "Conhecer o Chequetto", pill: "Pílula de gratidão do dia", save: "Salvar nossas conversas", say: "Escreva para o Chequetto…", share: "Compartilhar com um amigo", shareText: "Conheci o Chequetto — um companheiro acolhedor para dias mais claros.", note: "Crie sua conta grátis para salvar nossas conversas.",
  },
  es: {
    hello: (n: string) => `${n}, qué nombre tan bonito. Soy Chequetto y me alegra mucho que estés aquí. ¿Cómo está tu corazón hoy?`,
    sad: (n: string) => `${n}, siento que pese tanto ahora. Aquí no tienes que cargarlo solo — cuéntame qué pasó, a tu ritmo.`,
    anxious: (n: string) => `Respiremos juntos, ${n}: inhala en 4, sostén 4, exhala en 6. ¿Qué es lo que más te preocupa?`,
    tired: (n: string) => `Has dado mucho, ${n}. Descansar es parte del camino. ¿Qué podrías soltar hoy?`,
    happy: (n: string) => `¡Qué maravilla, ${n}! 🎉 Me encanta oír esto. ¿Qué lo hizo posible?`,
    grateful: (n: string) => `La gratitud te sienta bien, ${n}. Gracias por compartirla. ¿Qué más va bien?`,
    neutral: (n: string) => `Te escucho, ${n}. Cuéntame un poco más — ¿qué haría tu día más ligero?`,
    crisis: (n: string) => `${n}, gracias por contármelo. Tu vida importa. Habla ahora con alguien de confianza o con el número de emergencias local. Sigo aquí contigo.`,
    pills: ["Nombra algo pequeño que salió bien hoy.", "Alguien está mejor porque existes.", "Progreso, no perfección.", "Tu calma es un superpoder.", "Sé amable contigo como lo eres con otros."],
    ask: "¿Cómo te llamas?", askSub: "Tu nombre y tu edad. Nada más.", age: "Edad", start: "Conocer a Chequetto", pill: "Píldora de gratitud del día", save: "Guardar nuestras conversaciones", say: "Escríbele a Chequetto…", share: "Compartir con un amigo", shareText: "Conocí a Chequetto — un compañero cálido para días más claros.", note: "Crea tu cuenta gratis para guardar nuestras conversaciones.",
  },
  fr: {
    hello: (n: string) => `${n}, quel joli prénom. Je suis Chequetto et je suis heureux de vous accueillir. Comment allez-vous aujourd’hui ?`,
    sad: (n: string) => `${n}, je suis désolé que ce soit difficile en ce moment. Vous pouvez m’en parler à votre rythme.`,
    anxious: (n: string) => `Prenons un instant, ${n} : inspirez pendant 4 secondes, retenez 4, puis expirez pendant 6. Qu’est-ce qui vous préoccupe le plus ?`,
    tired: (n: string) => `Vous avez beaucoup donné, ${n}. Le repos fait aussi partie du chemin. Que pourriez-vous alléger aujourd’hui ?`,
    happy: (n: string) => `Quelle bonne nouvelle, ${n} ! 🎉 Qu’est-ce qui a rendu cela possible ?`,
    grateful: (n: string) => `La gratitude vous va bien, ${n}. Merci de la partager avec moi. Quoi d’autre se passe bien ?`,
    neutral: (n: string) => `Je vous écoute, ${n}. Qu’est-ce qui rendrait votre journée un peu meilleure ?`,
    crisis: (n: string) => `${n}, merci de me l’avoir confié. Votre vie compte. Contactez maintenant une personne de confiance ou les services d’urgence de votre pays. Je reste avec vous.`,
    pills: ["Remarquez une petite chose qui s’est bien passée aujourd’hui.", "Votre présence compte pour quelqu’un.", "Le progrès, pas la perfection.", "Votre calme est une force.", "Soyez aussi bienveillant envers vous-même qu’envers les autres."],
    ask: "Comment vous appelez-vous ?", askSub: "Votre prénom et votre âge. Rien de plus.", age: "Âge", start: "Découvrir Chequetto", pill: "Pensée positive du jour", save: "Enregistrer nos conversations", say: "Écrivez à Chequetto…", share: "Partager avec un ami", shareText: "J’ai découvert Chequetto, un compagnon chaleureux pour y voir plus clair.", note: "Créez un compte gratuit pour enregistrer vos conversations.",
  },
  de: {
    hello: (n: string) => `${n}, was für ein schöner Name. Ich bin Chequetto und freue mich, dass Sie hier sind. Wie geht es Ihnen heute?`,
    sad: (n: string) => `${n}, es tut mir leid, dass es gerade schwer ist. Sie können mir in Ihrem Tempo erzählen, was passiert ist.`,
    anxious: (n: string) => `Atmen wir kurz zusammen, ${n}: 4 Sekunden einatmen, 4 halten, 6 ausatmen. Was beschäftigt Sie gerade am meisten?`,
    tired: (n: string) => `Sie haben viel geleistet, ${n}. Ruhe gehört ebenfalls dazu. Was könnten Sie heute loslassen?`,
    happy: (n: string) => `Wie schön, ${n}! 🎉 Was hat das möglich gemacht?`,
    grateful: (n: string) => `Dankbarkeit steht Ihnen gut, ${n}. Danke, dass Sie das mit mir teilen. Was läuft noch gut?`,
    neutral: (n: string) => `Ich höre Ihnen zu, ${n}. Was würde Ihren Tag heute ein wenig leichter machen?`,
    crisis: (n: string) => `${n}, danke, dass Sie mir das anvertrauen. Ihr Leben ist wichtig. Wenden Sie sich jetzt an eine vertraute Person oder den örtlichen Notdienst. Ich bleibe hier bei Ihnen.`,
    pills: ["Nennen Sie eine kleine Sache, die heute gut gelaufen ist.", "Ihre Anwesenheit macht einen Unterschied.", "Fortschritt statt Perfektion.", "Ihre Ruhe ist eine Stärke.", "Seien Sie so freundlich zu sich selbst wie zu anderen."],
    ask: "Wie darf ich Sie nennen?", askSub: "Ihr Name und Ihr Alter. Sonst nichts.", age: "Alter", start: "Chequetto kennenlernen", pill: "Gedanke des Tages", save: "Gespräche speichern", say: "Schreiben Sie Chequetto…", share: "Mit Freunden teilen", shareText: "Ich habe Chequetto kennengelernt – einen warmherzigen Begleiter für mehr Klarheit.", note: "Erstellen Sie ein kostenloses Konto, um Gespräche zu speichern.",
  },
  it: {
    hello: (n: string) => `${n}, che bel nome. Sono Chequetto e sono felice che tu sia qui. Come ti senti oggi?`,
    sad: (n: string) => `${n}, mi dispiace che questo momento sia difficile. Puoi raccontarmi cosa è successo, con i tuoi tempi.`,
    anxious: (n: string) => `Respiriamo insieme, ${n}: inspira per 4 secondi, trattieni per 4 ed espira per 6. Che cosa ti preoccupa di più?`,
    tired: (n: string) => `Hai dato molto, ${n}. Anche il riposo fa parte del percorso. Che cosa potresti lasciare andare oggi?`,
    happy: (n: string) => `Che bella notizia, ${n}! 🎉 Che cosa l’ha resa possibile?`,
    grateful: (n: string) => `La gratitudine ti dona, ${n}. Grazie per averla condivisa con me. Cos’altro sta andando bene?`,
    neutral: (n: string) => `Ti ascolto, ${n}. Che cosa renderebbe la tua giornata un po’ più leggera?`,
    crisis: (n: string) => `${n}, grazie per avermelo raccontato. La tua vita è importante. Contatta subito una persona fidata o i servizi di emergenza locali. Resto qui con te.`,
    pills: ["Nota una piccola cosa che oggi è andata bene.", "La tua presenza conta per qualcuno.", "Progresso, non perfezione.", "La calma è una forza.", "Sii gentile con te stesso come lo sei con gli altri."],
    ask: "Come ti chiami?", askSub: "Il tuo nome e la tua età. Nient’altro.", age: "Età", start: "Conosci Chequetto", pill: "Pensiero positivo del giorno", save: "Salva le nostre conversazioni", say: "Scrivi a Chequetto…", share: "Condividi con un amico", shareText: "Ho conosciuto Chequetto, un compagno accogliente per fare chiarezza.", note: "Crea un account gratuito per salvare le conversazioni.",
  },
};

export const soulText = (l: Lang) => T[l];

export function soulReply(text: string, name: string, l: Lang) {
  const t = T[l];
  if (crisis.test(text)) return t.crisis(name);
  return t[detectMood(text)](name);
}

export function dailyPill(l: Lang) {
  const p = T[l].pills;
  return p[Math.floor(Date.now() / 86400000) % p.length] as string;
}
