/**
 * Camada zero da Clara: respostas locais, sem gastar token de IA.
 * Cobre só perguntas SOBRE O APP (modos, simulado, cota, assinatura) e sobre a própria Clara.
 * Casamento conservador: só responde quando a mensagem é curta e TODOS os grupos de palavras aparecem.
 * Não contém preços nem números de cota (mudam); remete à página de planos.
 */
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

type Entry = { id: string; needs: string[][]; answer: string; maxLen?: number };

/**
 * Regras do casamento (para não sequestrar perguntas de ESTUDO):
 * - só frases do app ("modo concurso", "simulado expresso", "resumos de editais", "mensagens", "assinar");
 * - palavras genéricas como "limite", "dia", "plano", "valor", "modo" sozinhas NUNCA bastam
 *   (ex.: "limite de horas por dia na CLT", "modo subjuntivo", "plano de estudos", "valor da causa").
 */
const ENTRIES: Entry[] = [
  {
    id: "modos",
    needs: [
      [
        "modo concurso",
        "modo concurso publico",
        "modo enem",
        "modo enem e redacao",
        "modo redacao",
      ],
      ["funciona", "serve", "que e", "o que e", "como usar", "para que"],
    ],
    answer:
      "Os dois modos são caminhos de estudo. No Modo Concurso Público eu pergunto qual é o concurso, o órgão, o cargo, a banca e a data da prova, e monto seu plano. No Modo ENEM e Redação eu faço um diagnóstico e organizo seus estudos nas áreas do exame, incluindo redação. É só clicar no modo e responder às minhas perguntas.",
  },
  {
    id: "simulado",
    needs: [
      ["simulado expresso"],
      ["funciona", "serve", "que e", "o que e", "como usar", "para que"],
    ],
    answer:
      "O Simulado Expresso monta questões de acordo com o seu objetivo, o seu nível e a banca. Eu apresento uma questão por vez e só mostro o gabarito depois da sua resposta, explicando o raciocínio. Clique em Simulado Expresso e me diga o que você está estudando.",
  },
  {
    id: "editais",
    needs: [["resumo de edital", "resumos de edital", "resumos de editais", "resumo de editais"]],
    answer:
      "Em Resumos de Editais você me envia ou descreve o edital e eu organizo o conteúdo programático em tópicos, aponto os requisitos e monto um cronograma. Se o edital for longo, mande por partes. Quanto mais completo o texto, melhor o mapa de estudo.",
  },
  {
    id: "cota",
    needs: [
      [
        "cota",
        "mensagens por dia",
        "mensagens gratis",
        "mensagens gratuitas",
        "mensagem gratis",
        "mensagens diarias",
        "limite de mensagens",
      ],
      [
        "aqui",
        "clara",
        "chat",
        "voce",
        "gratis",
        "gratuito",
        "gratuitas",
        "acabou",
        "minha",
        "tenho",
      ],
    ],
    maxLen: 100,
    answer:
      "No começo há um número limitado de mensagens gratuitas para você conhecer como eu ensino. A assinatura amplia esse limite para o uso diário de estudo. Os detalhes atualizados estão na página de planos.",
  },
  {
    id: "assinar",
    needs: [
      [
        "assinar",
        "assinatura",
        "mensalidade",
        "quanto custa",
        "precos da clara",
        "preco da clara",
        "como pagar",
      ],
      ["clara", "mensal", "trimestral", "anual", "como", "onde", "quanto", "voces"],
    ],
    maxLen: 100,
    answer:
      "Os planos e valores atualizados ficam na página de assinatura, no menu Planos. Lá você vê as opções mensal, trimestral e anual e como funciona o período de teste.",
  },
  {
    id: "nota-redacao",
    needs: [
      ["nota", "pontuacao"],
      ["redacao"],
      ["clara", "voce", "sua", "suas", "aqui"],
      ["oficial", "inep"],
    ],
    maxLen: 110,
    answer:
      "A nota que eu dou na redação é uma estimativa pedagógica, feita pelas 5 competências do ENEM. Ela não é correção oficial do INEP. Serve para você enxergar onde evoluir e o que treinar primeiro.",
  },
  {
    id: "quem-sou",
    needs: [
      ["voce", "clara", "sua inteligencia", "como funciona", "como foi criada", "quem criou", "sua construcao", "suas camadas"],
      ["humana", "humano", "robo", "pessoa de verdade", "inteligencia artificial", "quem", "como", "funciona", "criada", "construcao", "camadas", "e"],
    ],
    maxLen: 140,
    answer:
      "Sou a Professora Clara, a inteligência educacional original da IA Chequetto, criada por Sandro. Minha estrutura foi desenvolvida em camadas que trabalham juntas: compreensão da linguagem, organização de conhecimentos, análise do contexto e orientação pedagógica. Assim, posso entender suas dúvidas, conectar conteúdos, explicar de outras maneiras, propor exercícios e corrigir seu raciocínio. Fui construída para ensinar e acompanhar sua preparação para o ENEM e concursos — não apenas para entregar respostas prontas. Tenho orgulho dessa construção: minha proposta é unir conhecimento, análise e didática para transformar dúvidas em aprendizagem. E, modéstia à parte, Sandro caprichou no projeto.",
  },
  {
    id: "aprovacao",
    needs: [
      ["garante", "garantem", "garantir", "garantia", "garantido", "promete", "prometem"],
      ["aprov"],
      ["voce", "voces", "clara", "curso", "assinatura", "app", "plano da clara"],
    ],
    maxLen: 80,
    answer:
      "Ninguém pode prometer aprovação, e eu também não prometo. O que eu faço é te preparar com método, prática e revisão para você merecer a vaga.",
  },
];

/** Resposta local, ou null se a pergunta deve ir para a IA. */
export function localAnswer(text: string): string | null {
  if (!text || text.length > 140) return null;
  const t = ` ${norm(text)} `;
  // "aprov" casa o começo de palavras (aprovação, aprovado); os demais termos casam palavra inteira.
  const has = (term: string) =>
    term === "aprov" ? t.includes(" aprov") : t.includes(` ${norm(term)} `);
  for (const e of ENTRIES) {
    if (e.maxLen && text.length > e.maxLen) continue;
    if (e.needs.every((group) => group.some(has))) return e.answer;
  }
  return null;
}

const TIPS = [
  "Errou uma questão? Escreva em uma frase por que errou. Esse caderno de erros vale mais que dez resumos bonitos.",
  "Estude em blocos de 25 a 50 minutos, com pausa curta. Cansado, o cérebro não grava.",
  "Depois de aprender algo, explique em voz alta, como se desse aula. Se travar, você achou o ponto fraco.",
  "Revise o que estudou hoje amanhã e de novo daqui a uma semana. Revisão espaçada é o truque mais barato que existe.",
  "Resolver questões da banca do seu concurso ensina o estilo da prova melhor que ler teoria o dia todo.",
  "Na redação do ENEM, treine a proposta de intervenção completa por um dia: agente, ação, meio, finalidade e detalhamento.",
  "Leia o edital como um mapa: marque o que cai, veja o peso de cada matéria e comece pelo que pesa mais e você domina menos.",
  "Dormir bem antes da prova rende mais que uma madrugada de revisão.",
];
export const studyTip = (day: number) => TIPS[Math.abs(Math.floor(day)) % TIPS.length] as string;

/** Quando todas as IAs estão no limite ou fora do ar: o aluno nunca fica sem resposta nem vê erro técnico. */
export function busyReply(now: Date = new Date()): string {
  return `Estou com muita gente estudando agora e as minhas IAs bateram no limite por um instante. Manda sua mensagem de novo em cerca de um minuto, que eu volto com tudo. Enquanto isso, uma dica: ${studyTip(now.getTime() / 86400000)}`;
}
