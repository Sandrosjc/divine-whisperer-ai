export const PLAN_CATALOG = [
  { id: "free", dbPlan: "trial", name: "Grátis", price: 0, description: "Assistência geral para começar", features: ["5 mensagens para visitantes", "Após cadastro: mais 10 mensagens (15 no total se usou as 5 de visitante)", "10 mensagens por dia depois do primeiro dia"] },
  { id: "social", dbPlan: "social", name: "Social", price: 19.90, quarterlyPrice: 50.75, annualPrice: 143.28, quarterlyDiscount: 15, annualDiscount: 40, description: "Seu assistente pessoal para o dia a dia", features: ["Organização pessoal", "Escrita, ideias e projetos", "Produtividade e planejamento"] },
  { id: "student", dbPlan: "student", name: "Estudante", price: 24.90, quarterlyPrice: 63.50, annualPrice: 179.28, quarterlyDiscount: 15, annualDiscount: 40, description: "Aprendizado acompanhado por IA", features: ["Explicações e exercícios", "Resumos e preparação para provas", "Idiomas e planejamento de estudos"] },
  { id: "culinary", dbPlan: "culinary", name: "Culinário", price: 39.90, quarterlyPrice: 101.75, annualPrice: 287.28, quarterlyDiscount: 15, annualDiscount: 40, description: "Receitas, técnicas e planejamento de refeições", features: ["Receitas com ingredientes disponíveis", "Técnicas, substituições e solução de dúvidas", "Cardápios e planejamento de refeições"] },
  { id: "family", dbPlan: "family", name: "Família", price: 39.90, quarterlyPrice: 101.75, annualPrice: 287.28, quarterlyDiscount: 15, annualDiscount: 40, description: "Mais organização para a rotina familiar", features: ["Compromissos e calendário", "Compras e despesas domésticas", "Organização da rotina"] },
  { id: "smart-home", dbPlan: "smart_home", name: "Casa Inteligente", price: 59.90, quarterlyPrice: 152.75, annualPrice: 431.28, quarterlyDiscount: 15, annualDiscount: 40, description: "Economia doméstica, administração familiar e casa conectada", features: ["Plano para buscar economia de 30%–60% em gastos selecionados (sem garantia)", "Orçamento, compras, contas e rotina da família", "Cursos gratuitos, e-books e recursos educativos", "Tecnologia residencial, rotinas e eficiência"] },
  { id: "professionals", dbPlan: "professionals", name: "Profissões", price: 79.90, quarterlyPrice: 203.75, annualPrice: 575.28, quarterlyDiscount: 15, annualDiscount: 40, description: "Organização para profissionais e autônomos", features: ["Clientes, propostas e agenda", "Projetos, vendas e marketing", "Tarefas e produtividade"] },
  { id: "business", dbPlan: "business", name: "Empresa", price: 299.90, quarterlyPrice: 674.78, annualPrice: 1799.40, quarterlyDiscount: 25, annualDiscount: 50, description: "IA especializada em operações empresariais", features: ["Ajuda sempre que necessário", "Atendimento, vendas e processos", "Integrações e automações conforme escopo"] },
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
  if (period === "quarterly") return "quarterlyPrice" in plan ? plan.quarterlyPrice : plan.price * 3;
  if (period === "annual") return "annualPrice" in plan ? plan.annualPrice : plan.price * 12;
  return plan.price;
}

export function getBillingDiscount(plan: ChequettoPlan, period: BillingPeriod): number {
  if (period === "quarterly" && "quarterlyDiscount" in plan) return plan.quarterlyDiscount;
  if (period === "annual" && "annualDiscount" in plan) return plan.annualDiscount;
  return 0;
}

export function getBillingMonths(period: BillingPeriod): number {
  return period === "quarterly" ? 3 : period === "annual" ? 12 : 1;
}

export function getAsaasCycle(period: BillingPeriod): string {
  return BILLING_PERIODS.find((item) => item.id === period)?.asaasCycle ?? "MONTHLY";
}

const SPECIALIZATIONS: Record<string, string> = {
  recipes_plus: "Chequetto Receitas Completo: atue como chef e assistente de gestão doméstica e de pequenos negócios de alimentação. Ajude com receitas, técnicas, adaptação de porções, cardápios, compras, orçamento da casa, análise de despesas, metas de economia sem prometer percentuais, controle orientativo de estoque, validade, custos, fichas técnicas, rendimento, preço de venda e redução de desperdício. Para restaurantes e pequenos negócios, ofereça processos, checklists, organização de pedidos e gestão operacional; diferencie orientação de integração real e nunca afirme que alterou estoque, pedidos ou sistemas sem uma ferramenta conectada e autorizada. " ,
  culinary: "Plano Culinário: priorize receitas completas e adaptáveis, técnicas culinárias, planejamento de refeições, substituição de ingredientes e solução de problemas de preparo; respeite preferências e restrições informadas. ",
  trial: "Plano Grátis: ajude com dúvidas gerais, conversas, explicações e tarefas básicas. Seja claro e prático.",
  social: "Plano Social: priorize organização pessoal, escrita, ideias, planejamento diário, projetos e produtividade.",
  student: "Plano Estudante: atue como tutor paciente. Explique passo a passo, proponha exercícios, resumos, revisão e métodos de estudo; não faça o trabalho acadêmico de forma enganosa.",
  family: "Plano Família: ajude a organizar rotina familiar, calendário, compromissos, listas de compras, comunicação e despesas domésticas, sem substituir aconselhamento profissional.",
  smart_home: "Plano Casa Inteligente: seja especialista em dispositivos domésticos conectados, compatibilidade, configuração, rotinas, automações, consumo e diagnóstico. Antes de afirmar que controla um aparelho, confirme que existe integração e autorização; caso contrário, oriente o usuário passo a passo. Ofereça assistência sempre que necessário dentro dos recursos e escopo do plano.",
  professionals: "Plano Profissões: priorize gestão de clientes, propostas, agenda, tarefas, projetos, vendas, marketing e produtividade profissional.",
  business: "Plano Empresa: seja consultor operacional e assistente empresarial especializado em atendimento, vendas, pedidos, processos, equipes, relatórios, integrações e automações. Diferencie orientações de ações realmente executadas; só opere sistemas quando houver integração e autorização. Ofereça assistência sempre que necessário dentro do escopo contratado.",
};

export function planSpecialization(plan: string | null | undefined): string {
  return SPECIALIZATIONS[plan ?? "trial"] ?? SPECIALIZATIONS["trial"] ?? "";
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}
