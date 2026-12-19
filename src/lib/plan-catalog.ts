export const PLAN_CATALOG = [
  {
    id: "free",
    dbPlan: "trial",
    name: "Plano Grátis",
    badge: "INICIANTE",
    price: 0,
    periodLabel: "grátis para sempre",
    description: "Ideal para conhecer e tirar dúvidas do dia a dia.",
    features: [
      "10 mensagens diárias gratuitas",
      "5 mensagens livres para visitantes",
      "Histórico de conversas salvo na conta",
      "Respostas rápidas e inteligentes",
    ],
    buttonText: "Começar grátis",
    buttonLink: "/",
    isPopular: false,
  },
  {
    id: "monthly",
    dbPlan: "student",
    name: "Clara Completa — Mensal",
    badge: "ACESSO COMPLETO",
    price: 39.90,
    periodLabel: "/mês",
    description: "Professora Clara completa para ENEM e concursos públicos.",
    features: [
      "7 dias de teste gratuito",
      "Tutoria completa para ENEM e concursos",
      "Plano de estudos personalizado",
      "Questões, simulados e correções",
      "Acompanhamento da evolução",
      "Cancele quando quiser",
    ],
    buttonText: "Começar 7 dias grátis",
    billingPeriod: "monthly",
    isPopular: false,
  },
  {
    id: "quarterly",
    dbPlan: "student",
    name: "Clara Completa — Trimestral",
    badge: "ECONOMIZE 10%",
    price: 35.90,
    periodLabel: "/mês · R$ 107,70 por trimestre",
    discountBadge: "10% de desconto",
    description: "Acesso completo por três meses.",
    features: [
      "Tudo da Clara Completa incluído",
      "Equivalente a R$ 35,90 por mês",
      "Cobrança única de R$ 107,70 por trimestre",
      "Acesso completo durante 3 meses",
      "Plano de estudos e memória pedagógica",
      "Cancele antes da próxima renovação",
    ],
    buttonText: "Assinar por 3 meses",
    billingPeriod: "quarterly",
    isPopular: true,
  },
  {
    id: "annual",
    dbPlan: "student",
    name: "Clara Completa — Anual",
    badge: "MELHOR VALOR",
    price: 29.99,
    periodLabel: "/mês · R$ 359,88 por ano",
    discountBadge: "25% de desconto",
    description: "O menor valor mensal com acesso completo por um ano.",
    features: [
      "Tudo da Clara Completa incluído",
      "Equivalente a R$ 29,99 por mês",
      "Cobrança única de R$ 359,88 por ano",
      "Acesso completo durante 12 meses",
      "Plano de estudos e memória pedagógica",
      "Cancele antes da próxima renovação",
    ],
    buttonText: "Assinar por 1 ano",
    billingPeriod: "annual",
    isPopular: false,
  },
] as const;

export type ChequettoPlan = typeof PLAN_CATALOG[number];
export type BillingPeriod = "monthly" | "quarterly" | "annual";

export const BILLING_PERIODS: { id: BillingPeriod; label: string; months: number; asaasCycle: string }[] = [
  { id: "monthly", label: "Mensal", months: 1, asaasCycle: "MONTHLY" },
  { id: "quarterly", label: "Trimestral", months: 3, asaasCycle: "QUARTERLY" },
  { id: "annual", label: "Anual", months: 12, asaasCycle: "YEARLY" },
];

export type ChequettoPlanId = typeof PLAN_CATALOG[number]["dbPlan"];

export function getBillingPrice(plan: ChequettoPlan, period: BillingPeriod): number {
  if (plan.dbPlan === "student") {
    if (period === "quarterly") return 107.70;
    if (period === "annual") return 359.88;
    return 39.90;
  }
  if (plan.id === "quarterly" || period === "quarterly") return plan.id === "quarterly" ? 107.70 : plan.price * 3;
  if (plan.id === "annual" || period === "annual") return plan.id === "annual" ? 359.88 : plan.price * 12;
  return plan.price;
}

export function getBillingDiscount(plan: ChequettoPlan, period: BillingPeriod): number {
  if (plan.dbPlan === "student" && period === "quarterly") return 10;
  if (plan.dbPlan === "student" && period === "annual") return 25;
  return 0;
}

export function getBillingMonths(period: BillingPeriod): number {
  return period === "quarterly" ? 3 : period === "annual" ? 12 : 1;
}

export function getAsaasCycle(period: BillingPeriod): string {
  return BILLING_PERIODS.find((item) => item.id === period)?.asaasCycle ?? "MONTHLY";
}

const SPECIALIZATIONS: Record<string, string> = {
  recipes_plus: "Chequetto Receitas Completo: atue como chef e assistente de gestão doméstica e de pequenos negócios de alimentação. Ajude com receitas, técnicas, adaptação de porções, cardápios, compras, orçamento da casa, análise de despesas, metas de economia sem prometer percentuais, controle orientativo de estoque, validade, custos, fichas técnicas, rendimento, preço de venda e redução de desperdício. Para restaurantes e pequenos negócios, ofereça processos, checklists, organização de pedidos e gestão operacional; diferencie orientação de integração real e nunca afirme que alterou estoque, pedidos ou sistemas sem uma ferramenta conectada e autorizada. ",
  culinary: "Plano Culinário: priorize receitas completas e adaptáveis, técnicas culinárias, planejamento de refeições, substituição de ingredientes e solução de problemas de preparo; respeite preferências e restrições informadas. ",
  trial: "Plano Grátis: ajude com dúvidas gerais, conversas, explicações e tarefas básicas. Seja claro e prático.",
  social: "Plano Social: priorize organização pessoal, escrita, ideias, planejamento diário, projetos e produtividade.",
  student: "Professora Clara: seja uma tutora de IA completa para ENEM e concursos públicos. Ensine com paciência, humor leve e rigor; faça diagnóstico, plano de estudos adaptativo, aulas, questões por banca, simulados, correção orientativa de redação pelas cinco competências do ENEM, leitura e organização de editais, revisão espaçada e acompanhamento persistente da evolução. Faça uma questão por vez durante a prática e espere a resposta antes de revelar o gabarito. Nunca prometa aprovação, invente questões oficiais ou apresente nota estimada como nota oficial.",
  family: "Plano Família: ajude a organizar rotina familiar, calendário, compromissos, listas de compras, comunicação e despesas domésticas, sem substituir aconselhamento profissional.",
  smart_home: "Plano Casa Inteligente: seja especialista em dispositivos domésticos conectados, compatibilidade, configuração, rotinas, automações, consumo e diagnóstico. Antes de afirmar que controla um aparelho, confirme que existe integração e autorização; caso contrário, oriente o usuário passo a passo. Ofereça assistência sempre que necessário dentro dos recursos e escopo do plano.",
  professionals: "Plano Profissões: priorize gestão de clientes, propostas, agenda, tarefas, projetos, vendas, marketing e produtividade profissional.",
  business: "Plano Empresa: seja consultor operacional e assistente empresarial especializado em atendimento, vendas, pedidos, processos, equipes, relatórios, integrações e automações. Diferencie orientações de ações realmente executadas; só opere sistemas quando houver integração e autorização. Ofereça assistência sempre que necessário dentro do escopo contratado.",
};

export function planSpecialization(plan: string | null | undefined): string {
  const normalizedPlan = plan === "pro_trial" || plan === "pro" ? "student" : plan ?? "trial";
  return SPECIALIZATIONS[normalizedPlan] ?? SPECIALIZATIONS["trial"] ?? "";
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}
