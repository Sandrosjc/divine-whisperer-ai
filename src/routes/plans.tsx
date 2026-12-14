import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Loader2, MessageCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { BILLING_PERIODS, PLAN_CATALOG, formatBRL, getBillingDiscount, getBillingMonths, getBillingPrice, type BillingPeriod } from "@/lib/plan-catalog";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/plans")({
  head: () => ({
    meta: [
      { title: "Planos e Preços de IA — Chequetto | A Mais Acessível do Brasil" },
      { name: "description", content: "Conheça todos os planos da Chequetto: Grátis, Estudante, Família, Profissionais Liberais e Empresas. Inteligência artificial potente com planos justos e transparentes." },
      { property: "og:title", content: "Planos e Preços Chequetto AI" },
      { property: "og:description", content: "Conheça os planos e converse com a Chequetto AI." },
      { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
      { property: "og:url", content: "https://www.chequetto.online/plans" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/plans" }],
  }),
  component: () => <FirstContact />,
});

const PLAN_DETAILS: Record<string, { headline: string; intro: string; sections: { title: string; items: string[] }[] }> = {
  free: {
    headline: "Conheça a Chequetto e comece no seu ritmo",
    intro: "Uma porta de entrada para conversar, aprender, criar ideias e resolver tarefas cotidianas com inteligência artificial.",
    sections: [
      { title: "Conversa e conhecimento", items: ["Tire dúvidas e explore assuntos variados", "Peça explicações claras, exemplos e passo a passo", "Ajuda para escrever, revisar e organizar ideias"] },
      { title: "Criatividade e rotina", items: ["Crie listas, mensagens e sugestões", "Planeje pequenas tarefas e objetivos", "Experimente a IA antes de escolher um plano"] },
      { title: "Como funciona", items: ["Uso gratuito com limites de mensagens", "Crie uma conta para salvar seu histórico", "Conheça os planos especializados quando precisar"] },
    ],
  },
  social: {
    headline: "Sua parceira pessoal para organizar a vida e tirar ideias do papel",
    intro: "Uma assistente para comunicação, criatividade, planejamento, produtividade e projetos pessoais.",
    sections: [
      { title: "Organização pessoal", items: ["Planejamento semanal e listas de prioridades", "Rotinas, metas e hábitos que você quer acompanhar", "Organização de tarefas e lembretes para você configurar"] },
      { title: "Comunicação e escrita", items: ["Mensagens, e-mails, convites e textos", "Revisão de clareza, tom e gramática", "Ideias para conversas, apresentações e publicações"] },
      { title: "Ideias e projetos", items: ["Transforme ideias em etapas práticas", "Brainstorming, planejamento e análise de opções", "Apoio para produtividade e tomada de decisões"] },
    ],
  },
  student: {
    headline: "Aprenda com explicações, prática e acompanhamento",
    intro: "Uma tutora de IA que ajuda a entender o conteúdo, treinar e estudar de forma organizada, respeitando seu ritmo.",
    sections: [
      { title: "Aprendizagem guiada", items: ["Explique matérias difíceis em linguagem simples", "Exemplos passo a passo e analogias", "Adapte a explicação ao nível informado"] },
      { title: "Exercícios e revisão", items: ["Crie questões e simulados de prática", "Corrija respostas e explique os erros", "Faça resumos, mapas de ideias e fichas de revisão"] },
      { title: "Estudos e cursos", items: ["Monte cronogramas para provas e trabalhos", "Organize trilhas de estudo e cursos que você escolher", "Pratique idiomas, vocabulário e conversação"] },
    ],
  },
  culinary: {
    headline: "Receitas melhores, cozinha organizada e criatividade todos os dias",
    intro: "Uma assistente especializada em culinária para transformar ingredientes disponíveis em refeições, ensinar técnicas e ajudar você a planejar cardápios com praticidade.",
    sections: [
      { title: "Receitas com o que você tem", items: ["Crie receitas a partir dos ingredientes disponíveis", "Adapte preparos ao tempo, orçamento e utensílios", "Sugira substituições quando faltar algum ingrediente", "Aproveite melhor alimentos e reduza desperdícios"] },
      { title: "Técnicas e soluções na cozinha", items: ["Explique técnicas culinárias passo a passo", "Ajude a corrigir preparos que deram errado", "Oriente sobre ponto, textura, temperatura e conservação", "Adapte quantidades e porções"] },
      { title: "Cardápios e planejamento", items: ["Monte cardápios para a semana e ocasiões especiais", "Organize listas de compras por categoria", "Sugira opções para diferentes preferências alimentares", "Planeje refeições práticas para a rotina"] },
    ],
  },
  family: {
    headline: "Mais tranquilidade, organização e economia para toda a família",
    intro: "Transforme a Chequetto em uma parceira para cuidar do planejamento da casa, compromissos, alimentação, compras, aprendizado e momentos em família.",
    sections: [
      { title: "Casa e rotina em ordem", items: ["Organize agendas, compromissos e eventos familiares", "Crie listas de tarefas e divisão de atividades domésticas", "Planeje a semana, férias, passeios e celebrações", "Prepare checklists para viagens, escola e ocasiões especiais"] },
      { title: "Economia e compras inteligentes", items: ["Monte orçamento doméstico e acompanhe categorias de gastos", "Organize listas de mercado para evitar compras esquecidas", "Compare opções e custo-benefício a partir dos dados que você fornecer", "Planeje refeições com foco em aproveitar ingredientes e reduzir desperdício", "Crie metas de economia e planos para despesas futuras"] },
      { title: "Alimentação e planejamento", items: ["Sugestões de cardápios semanais conforme preferências", "Receitas com o que já existe na geladeira ou despensa", "Lista de ingredientes organizada por setor do mercado", "Ideias para marmitas, lanches e refeições de ocasiões especiais"] },
      { title: "Estudos, cursos e desenvolvimento", items: ["Ajude a organizar estudos, tarefas e horários de cada pessoa", "Explique temas escolares e crie exercícios de prática", "Monte roteiros de aprendizado e planos para cursos", "Sugira atividades criativas, leitura e projetos educativos"] },
      { title: "Eventos e momentos especiais", items: ["Planeje aniversários, festas, encontros e datas comemorativas", "Crie ideias de decoração, convites, jogos e programação", "Organize orçamento, lista de convidados e checklist", "Sugira passeios e atividades de acordo com preferências e orçamento"] },
      { title: "Administração da família e aprendizado acessível", items: ["Centralize planejamento de tarefas, compromissos, responsabilidades e metas da família", "Organize orçamento, despesas recorrentes, contas a pagar e objetivos de economia", "Sugira cursos online gratuitos, materiais educativos e e-books gratuitos conforme interesses e idade", "Monte calendários de estudos, atividades, leituras e cursos para cada familiar", "Ajude a encontrar recursos gratuitos e links oficiais, verificando disponibilidade quando solicitado"] },
      { title: "Bem-estar e comunicação", items: ["Ajude a organizar pausas, lazer e rotina equilibrada", "Sugira atividades para fazer juntos e ideias para fortalecer convivência", "Prepare mensagens, combinados e conversas com respeito", "Organize informações e perguntas para levar a profissionais quando necessário"] },
    ],
  },
  "smart-home": {
    headline: "Casa Inteligente: economize, organize e simplifique sua casa",
    intro: "Uma assistente dedicada à economia doméstica, administração familiar e tecnologia residencial. A meta é identificar oportunidades de reduzir gastos em categorias selecionadas — podendo chegar a 30%–60% em situações específicas, sem garantia: o resultado depende dos hábitos, despesas atuais e oportunidades reais de cada casa.",
    sections: [
      { title: "Economia doméstica e orçamento", items: ["Analise despesas informadas e identifique desperdícios, cobranças recorrentes e gastos que podem ser revistos", "Monte orçamento por categoria: mercado, energia, água, internet, transporte, assinaturas e lazer", "Crie metas e planos de economia personalizados; compare antes e depois para acompanhar resultados", "Planeje compras, cardápios, aproveitamento de alimentos e listas para reduzir desperdício", "Compare produtos, serviços, preços e custo-benefício com informações fornecidas ou pesquisa atual quando solicitada", "Faça um plano de ação para buscar economias relevantes — inclusive uma meta de 30% a 60% em categorias onde houver margem real, sem prometer esse resultado"] },
      { title: "Administração da casa e da família", items: ["Organize calendário familiar, compromissos, tarefas, divisão de responsabilidades e listas", "Planeje contas a pagar, despesas futuras, compras, manutenção e metas da casa", "Prepare rotinas para cada pessoa, planejamento semanal e checklists para viagens e eventos", "Ajude a organizar informações e documentos da família, sem substituir serviços profissionais"] },
      { title: "Cursos gratuitos, e-books e desenvolvimento", items: ["Encontre cursos gratuitos online, materiais de estudo, e-books e leituras conforme os interesses da família", "Sugira recursos de instituições confiáveis e links oficiais; confirme disponibilidade quando solicitado", "Monte trilhas de aprendizagem, calendários, metas de leitura e acompanhamento dos estudos", "Apoie aprendizagem de tecnologia, educação financeira, idiomas, culinária e habilidades práticas"] },
      { title: "Casa conectada e tecnologia", items: ["Orientação passo a passo para dispositivos e aplicativos compatíveis", "Ajuda para identificar requisitos de rede, hub e conexão", "Organize seus aparelhos por cômodo e finalidade", "Planeje rotinas e automações de iluminação, conforto e segurança quando os dispositivos suportarem"] },
      { title: "Energia, água e manutenção", items: ["Sugira hábitos para reduzir consumo de energia e água e explique como medir o resultado", "Checklist para problemas de conexão e funcionamento de equipamentos", "Planeje manutenção preventiva, compras de reposição e cuidados por cômodo", "Ajude a documentar dispositivos, configurações e tarefas de manutenção"] },
    ],
  },
  professionals: {
    headline: "Mais organização para sua profissão e seus clientes",
    intro: "Uma assistente para profissionais e autônomos que precisam organizar atendimento, agenda, propostas, projetos e divulgação.",
    sections: [
      { title: "Clientes e atendimento", items: ["Organize cadastro e informações fornecidas sobre clientes", "Prepare respostas, mensagens e follow-ups", "Crie modelos de atendimento e propostas"] },
      { title: "Agenda e projetos", items: ["Planeje compromissos, entregas e prazos", "Transforme projetos em tarefas e etapas", "Prepare listas de prioridades e acompanhamento"] },
      { title: "Vendas e marketing", items: ["Crie ideias de conteúdo e campanhas", "Escreva anúncios, descrições e apresentações", "Estruture ofertas, argumentos e estratégias de divulgação"] },
      { title: "Produtividade profissional", items: ["Modelos de documentos e checklists", "Organização de processos repetitivos", "Análise de alternativas e planejamento de objetivos"] },
    ],
  },
  business: {
    headline: "Inteligência artificial para apoiar a operação da sua empresa",
    intro: "Um assistente empresarial para estruturar processos, melhorar atendimento, apoiar vendas, organizar informações e planejar automações conforme o escopo contratado.",
    sections: [
      { title: "Atendimento e relacionamento", items: ["Estruture fluxos e respostas para dúvidas frequentes", "Crie padrões de comunicação e atendimento", "Organize informações de clientes e oportunidades"] },
      { title: "Vendas e operações", items: ["Apoio a propostas, follow-ups e organização comercial", "Mapeamento de processos e checklists operacionais", "Planejamento de tarefas, equipes e prioridades"] },
      { title: "Gestão e análise", items: ["Relatórios e indicadores a partir de dados fornecidos", "Organização de documentos e procedimentos", "Análise de problemas e propostas de melhoria"] },
      { title: "Integrações e personalização", items: ["Planejamento de automações e integrações possíveis", "Assistentes personalizados conforme avaliação técnica", "Escopo, orçamento e aprovação prévios antes de serviços adicionais"] },
    ],
  },
};

function BillingPeriodSelector({ value, onChange }: { value: BillingPeriod; onChange: (value: BillingPeriod) => void }) {
  return <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Periodicidade da assinatura">
    {BILLING_PERIODS.map((period) => <button key={period.id} type="button" onClick={() => onChange(period.id)} aria-pressed={value === period.id}
      className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${value === period.id ? "border-gold bg-gold text-background shadow-sm" : "border-border bg-card text-muted-foreground hover:border-gold/60 hover:text-foreground"}`}>
      {period.label}{period.id === "annual" ? " · maior economia" : ""}
    </button>)}
  </div>;
}

function SubscribeButton({ plan, billingPeriod, label = "Escolher pagamento" }: { plan: (typeof PLAN_CATALOG)[number]; billingPeriod: BillingPeriod; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"CREDIT_CARD" | "PIX" | "BOLETO">("PIX");
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [fullName, setFullName] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session || data.session.user.is_anonymous) return;
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", data.session.user.id).maybeSingle();
      if (active && profile?.full_name) setFullName(profile.full_name);
    })();
    return () => { active = false; };
  }, []);

  async function subscribe(resume?: { paymentMethod?: "CREDIT_CARD" | "PIX" | "BOLETO"; cpfCnpj?: string; fullName?: string }) {
    if (busy) return;
    const selectedPaymentMethod = resume?.paymentMethod ?? paymentMethod;
    const selectedCpfCnpj = resume?.cpfCnpj ?? cpfCnpj;
    const selectedFullName = (resume?.fullName ?? fullName).trim().replace(/\s+/g, " ");
    const document = selectedCpfCnpj.replace(/\D/g, "");
    if (selectedFullName.split(" ").filter(Boolean).length < 2) {
      toast.error("Por favor, informe seu nome completo com sobrenome.");
      return;
    }
    if (document.length !== 11 && document.length !== 14) {
      toast.error("Informe um CPF ou CNPJ válido para gerar a cobrança.");
      return;
    }
    setBusy(true);
    try {
      // Preserve the complete selection before any authentication/profile check.
      // This is required both for new accounts and for authenticated accounts whose
      // onboarding profile is not yet complete.
      const pendingCheckout = {
        plan: plan.dbPlan,
        planId: plan.id,
        billingPeriod,
        paymentMethod: selectedPaymentMethod,
        cpfCnpj: document,
        fullName: selectedFullName,
      };
      sessionStorage.setItem("chq-pending-checkout", JSON.stringify(pendingCheckout));

      const { data } = await supabase.auth.getSession();
      if (!data.session || data.session.user.is_anonymous) {
        const params = new URLSearchParams({ next: "checkout", plan: plan.dbPlan, planId: plan.id, billingPeriod, paymentMethod: selectedPaymentMethod });
        window.location.assign(`/auth?${params.toString()}`);
        return;
      }
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ plan: plan.dbPlan, billingPeriod, paymentMethod: selectedPaymentMethod, cpfCnpj: document, fullName: selectedFullName }),
      });
      const result = await response.json().catch(() => ({})) as { checkoutUrl?: string; paymentUrl?: string; error?: string };
      const destination = result.checkoutUrl ?? result.paymentUrl;
      if (!response.ok || !destination) {
        if (result.error === "onboarding_required") {
          // Keep the pending plan/payment selection and complete the required profile.
          window.location.assign("/onboarding?resumeCheckout=1");
          return;
        }
        const message = result.error === "payment_not_configured"
            ? "O pagamento ainda não está configurado no servidor."
            : result.error === "invalid_cpf_cnpj"
              ? "Confira o CPF ou CNPJ informado."
              : result.error === "asaas_customer_lookup_failed"
                ? "Não foi possível consultar sua conta no Asaas. Tente novamente em instantes."
                : result.error === "asaas_customer_create_failed"
                  ? "O Asaas recusou o cadastro do pagador. Confira o nome completo e o CPF/CNPJ."

                : result.error === "asaas_subscription_failed"
                  ? "O Asaas não conseguiu criar a assinatura. Confira os dados e tente novamente."
                  : result.error === "first_payment_not_ready"
                    ? "A assinatura foi criada, mas a primeira cobrança ainda está sendo preparada. Tente novamente em instantes ou fale com nosso atendimento."
                    : "Não foi possível iniciar o pagamento. Tente novamente.";
        toast.error(message);
        return;
      }
      sessionStorage.removeItem("chq-pending-checkout");
      window.location.assign(destination);
    } catch {
      toast.error("Não foi possível conectar ao pagamento. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  const subscribeRef = useRef(subscribe);
  subscribeRef.current = subscribe;
  const resumeStarted = useRef(false);
  useEffect(() => {
    if (resumeStarted.current || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("resumeCheckout") !== "1") return;
    try {
      const raw = sessionStorage.getItem("chq-pending-checkout");
      if (!raw) return;
      const pending = JSON.parse(raw) as { plan?: string; planId?: string; billingPeriod?: BillingPeriod; paymentMethod?: "CREDIT_CARD" | "PIX" | "BOLETO"; cpfCnpj?: string; fullName?: string };
      if (pending.plan !== plan.dbPlan || pending.billingPeriod !== billingPeriod) return;
      resumeStarted.current = true;
      setPaymentMethod(pending.paymentMethod ?? "PIX");
      setCpfCnpj(pending.cpfCnpj ?? "");
      setFullName(pending.fullName ?? "");
      const pendingDocument = (pending.cpfCnpj ?? "").replace(/\D/g, "");
      if (pendingDocument.length !== 11 && pendingDocument.length !== 14) {
        setOpen(true);
        return;
      }
      void subscribeRef.current(pending);
    } catch {
      toast.error("Não foi possível recuperar sua contratação. Escolha o pagamento novamente.");
    }
  }, [plan.dbPlan, billingPeriod]);

  return <>
    <Button onClick={() => setOpen(true)} disabled={busy} className="w-full">{label}</Button>
    {open && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setOpen(false); }}>
      <section role="dialog" aria-modal="true" aria-labelledby={`payment-title-${plan.id}`} className="w-full max-w-md rounded-2xl border border-gold/40 bg-card p-5 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div><p className="text-xs uppercase tracking-wider text-gold">Chequetto · Contratação</p><h2 id={`payment-title-${plan.id}`} className="mt-1 text-xl font-semibold">Como deseja pagar?</h2><p className="mt-1 text-sm text-muted-foreground">{plan.name} · {formatBRL(getBillingPrice(plan, billingPeriod))} por {billingPeriod === "monthly" ? "mês" : billingPeriod === "quarterly" ? "trimestre" : "ano"}</p></div>
          <button type="button" aria-label="Fechar" disabled={busy} onClick={() => setOpen(false)} className="rounded-lg px-2 py-1 text-xl text-muted-foreground hover:bg-muted">×</button>
        </div>
        <div className="grid gap-2">
          {([
            ["CREDIT_CARD", "Cartão de crédito", "Cobrança recorrente automática no cartão."],
            ["PIX", "Pix", "Cobrança recorrente; Pix Automático pode ser oferecido pelo Asaas se a conta for elegível."],
            ["BOLETO", "Boleto bancário", "O Asaas gera os boletos de cada ciclo; o pagamento é feito pelo cliente."],
          ] as const).map(([value, label, description]) => <button key={value} type="button" onClick={() => setPaymentMethod(value)} aria-pressed={paymentMethod === value} className={`rounded-xl border p-3 text-left transition ${paymentMethod === value ? "border-gold bg-gold/10" : "border-border hover:border-gold/50"}`}>
            <span className="flex items-center gap-2 font-semibold"><span className={`flex h-4 w-4 items-center justify-center rounded-full border ${paymentMethod === value ? "border-gold" : "border-muted-foreground"}`}>{paymentMethod === value && <span className="h-2 w-2 rounded-full bg-gold" />}</span>{label}</span>
            <span className="mt-1 block pl-6 text-xs leading-5 text-muted-foreground">{description}</span>
          </button>)}
        </div>
        <div className="mt-4">
          <label htmlFor={`full-name-${plan.id}`} className="mb-1 block text-sm font-medium">Nome completo do pagador</label>
          <input id={`full-name-${plan.id}`} type="text" autoComplete="name" required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Seu nome e sobrenome" className="mb-3 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-gold focus:ring-1 focus:ring-gold" />
          <label htmlFor={`cpf-cnpj-${plan.id}`} className="mb-1 block text-sm font-medium">CPF ou CNPJ do pagador</label>
          <input id={`cpf-cnpj-${plan.id}`} inputMode="numeric" autoComplete="off" required maxLength={18} value={cpfCnpj} onChange={(event) => setCpfCnpj(event.target.value.replace(/[^0-9]/g, "").slice(0, 14))} placeholder="CPF com 11 ou CNPJ com 14 dígitos" className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-gold focus:ring-1 focus:ring-gold" />
          <p className="mt-1 text-xs text-muted-foreground">Obrigatório para cadastrar o pagador e emitir a cobrança pelo Asaas.</p>
        </div>
        <div className="mt-5 flex gap-2">
          <Button type="button" variant="outline" className="flex-1" disabled={busy} onClick={() => setOpen(false)}>Voltar</Button>
          <Button type="button" className="flex-1" disabled={busy} onClick={() => void subscribe()}>{busy ? <><Loader2 className="me-2 h-4 w-4 animate-spin" />Preparando...</> : "Continuar para pagar"}</Button>
        </div>
        <p className="mt-3 text-center text-[11px] leading-4 text-muted-foreground">O plano só é ativado após a confirmação do pagamento pelo Asaas.</p>
      </section>
    </div>}
  </>;
}

export function PlanDetailPage({ planId }: { planId: string }) {
  const selectedPlan = PLAN_CATALOG.find((plan) => plan.id === planId);
  const detail = selectedPlan ? PLAN_DETAILS[selectedPlan.id] : undefined;
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>(() => {
    if (typeof window === "undefined") return "annual";
    const requested = new URLSearchParams(window.location.search).get("billingPeriod");
    return requested === "monthly" || requested === "quarterly" || requested === "annual" ? requested : "annual";
  });
  if (!selectedPlan || !detail) return <main className="min-h-screen p-8 text-center"><h1 className="text-2xl font-semibold">Plano não encontrado</h1><Button asChild className="mt-4"><Link to="/plans">Ver todos os planos</Link></Button></main>;
  return <main className="min-h-screen px-4 py-8 md:px-8">
      <div className="mx-auto max-w-5xl">
        <Button asChild variant="ghost" className="mb-6"><Link to="/plans"><ArrowLeft className="me-2 h-4 w-4" />Voltar para todos os planos</Link></Button>
        <header className={`mb-6 rounded-2xl border p-6 md:p-8 ${selectedPlan.id === "smart-home" ? "border-gold bg-gradient-to-br from-gold/20 via-card to-card shadow-glow" : selectedPlan.id === "family" ? "border-gold bg-gradient-to-br from-gold/15 via-card to-card" : "bg-card"}`}>
          {selectedPlan.id === "family" && <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-gold px-3 py-1 text-xs font-bold text-background"><Sparkles className="h-4 w-4" />PLANO RECOMENDADO</div>}
          {selectedPlan.id === "smart-home" && <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-gold px-3 py-1 text-xs font-bold text-background"><Sparkles className="h-4 w-4" />MAIS CONTROLE PARA SUA CASA</div>}
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Chequetto · Plano {selectedPlan.name}</p>
          <h1 className="mt-2 text-3xl font-semibold md:text-5xl">{detail.headline}</h1>
          <p className="mt-4 max-w-3xl text-muted-foreground md:text-lg">{detail.intro}</p>
          {selectedPlan.id === "smart-home" && <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border bg-background/70 p-3"><p className="font-semibold">Economia doméstica</p><p className="mt-1 text-sm text-muted-foreground">Encontre oportunidades para reduzir desperdícios e rever despesas.</p></div>
            <div className="rounded-xl border bg-background/70 p-3"><p className="font-semibold">Família organizada</p><p className="mt-1 text-sm text-muted-foreground">Planeje contas, tarefas, compras e compromissos em um só lugar.</p></div>
            <div className="rounded-xl border bg-background/70 p-3"><p className="font-semibold">Aprendizado gratuito</p><p className="mt-1 text-sm text-muted-foreground">Descubra cursos, e-books e materiais educativos gratuitos.</p></div>
          </div>}
          {selectedPlan.price > 0 && <div className="mt-6 space-y-3">
            <h2 className="text-lg font-semibold">Escolha como deseja pagar</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {BILLING_PERIODS.map((period) => {
                const price = getBillingPrice(selectedPlan, period.id);
                const months = getBillingMonths(period.id);
                const discount = getBillingDiscount(selectedPlan, period.id);
                return <section key={period.id} className={`rounded-xl border p-4 ${billingPeriod === period.id ? "border-gold bg-gold/10 ring-1 ring-gold/30" : "border-border bg-background/60"}`}>
                  <p className="text-sm font-semibold">{period.label}</p>
                  <p className="mt-2 text-2xl font-bold">{formatBRL(price)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{period.id === "monthly" ? "Cobrança todo mês" : `Cobrança a cada ${months} meses`}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{formatBRL(price / months)} por mês equivalente{discount > 0 ? ` · economia de ${discount}%` : ""}</p>
                  <div className="mt-3"><SubscribeButton plan={selectedPlan} billingPeriod={period.id} label={`Contratar ${period.label.toLowerCase()}`} /></div>
                </section>;
              })}
            </div>
            <Button asChild variant="outline"><a href="https://wa.me/5528999038527" target="_blank" rel="noreferrer"><MessageCircle className="me-2 h-4 w-4" />Falar sobre este plano</a></Button>
          </div>}
          {selectedPlan.price === 0 && <div className="mt-6"><p className="text-3xl font-bold">Grátis</p><Button asChild className="mt-3 w-full max-w-sm"><Link to="/">Começar grátis</Link></Button></div>}
        </header>
        <div className="grid gap-5 md:grid-cols-2">
          {detail.sections.map((section) => <section key={section.title} className="rounded-xl border bg-card p-5 md:p-6">
            <h2 className="mb-4 text-xl font-semibold text-gold">{section.title}</h2>
            <ul className="space-y-3">{section.items.map((item) => <li key={item} className="flex gap-3 text-sm leading-6 md:text-base"><Check className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />{item}</li>)}</ul>
          </section>)}
        </div>
        <p className="mt-8 text-center text-xs leading-6 text-muted-foreground">Recursos, ações externas, integrações e automações dependem de disponibilidade técnica, compatibilidade e autorização. Personalizações podem exigir avaliação e orçamento prévios. Assinatura recorrente via Asaas por cartão, Pix ou boleto; o plano é liberado somente após confirmação do pagamento.</p>
      </div>
    </main>;;
}

function Plans() {
  const query = typeof window === "undefined" ? null : new URLSearchParams(window.location.search);
  const detailId = query?.get("detail");
  const selectedPlan = PLAN_CATALOG.find((plan) => plan.id === detailId);
  const detail = selectedPlan ? PLAN_DETAILS[selectedPlan.id] : undefined;
  const paymentState = query?.get("payment");
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>(() => {
    const requested = query?.get("billingPeriod");
    return requested === "monthly" || requested === "quarterly" || requested === "annual" ? requested : "annual";
  });

  if (selectedPlan && detail) return <PlanDetailPage planId={selectedPlan.id} />;

  return <main className="min-h-screen px-2 py-3 md:h-[100dvh] md:overflow-hidden md:px-4 md:py-3">
    <div className="mx-auto flex h-full max-w-[1800px] flex-col">
      <Button asChild variant="ghost" size="sm" className="mb-1 shrink-0"><Link to="/"><ArrowLeft className="me-2 h-4 w-4" />Voltar</Link></Button>
      {paymentState === "processing" && <p role="status" className="mx-auto mb-2 max-w-3xl shrink-0 rounded-lg border p-2 text-center text-xs">Estamos aguardando a confirmação segura do Asaas. Seu plano será liberado após a confirmação do pagamento.</p>}
      {paymentState === "canceled" && <p role="status" className="mx-auto mb-2 max-w-3xl shrink-0 rounded-lg border p-2 text-center text-xs">Checkout cancelado. Nenhum plano foi ativado.</p>}
      {paymentState === "expired" && <p role="status" className="mx-auto mb-2 max-w-3xl shrink-0 rounded-lg border p-2 text-center text-xs">Checkout expirado. Você pode iniciar uma nova contratação.</p>}
      <header className="mx-auto mb-3 shrink-0 text-center">
        <p className="mb-1 text-[10px] uppercase tracking-[0.25em] text-gold">Chequetto · Planos</p>
        <h1 className="font-display text-2xl font-semibold md:text-3xl">Escolha o assistente ideal para sua vida</h1>
        <p className="mt-1 text-xs text-muted-foreground">Escolha a periodicidade e veja o valor total e a economia de cada plano.</p>
        <div className="mt-3"><BillingPeriodSelector value={billingPeriod} onChange={setBillingPeriod} /></div>
      </header>
      <style>{`
        @media (min-width: 768px) {
          .chq-plan-card { min-width: 0; transform-origin: center center; transition: transform 220ms ease, box-shadow 220ms ease, border-color 220ms ease; }
          .chq-plan-card:hover, .chq-plan-card:focus-within { transform: scale(1.055); z-index: 20; box-shadow: 0 16px 38px rgba(0,0,0,.42); border-color: var(--gold); }
          .chq-plan-card:nth-child(1):hover { transform-origin: left center; }
          .chq-plan-card:nth-child(7):hover { transform-origin: right center; }
        }
      `}</style>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto pb-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 xl:grid-rows-2 xl:overflow-visible">
        {PLAN_CATALOG.map((plan) => <article key={plan.id} className={`chq-plan-card flex min-h-[290px] flex-col rounded-xl border bg-card p-3 md:min-h-0 md:p-2.5 xl:h-full ${plan.id === "family" ? "border-gold ring-1 ring-gold/30" : "border-border"}`}>
          {plan.id === "family" && <div className="mb-1 inline-flex w-fit items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-background"><Sparkles className="h-3 w-3" />RECOMENDADO</div>}
          <a href={`/plans?detail=${plan.id}&billingPeriod=${billingPeriod}`} className="flex flex-1 flex-col rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
            <h2 className="text-base font-semibold leading-tight">{plan.name}</h2>
            <p className="mt-1 min-h-8 text-[11px] leading-4 text-muted-foreground">{plan.description}</p>
            {plan.price > 0 ? <div className="my-2 space-y-1.5">
              {BILLING_PERIODS.map((period) => <div key={period.id} className={`flex items-center justify-between gap-2 rounded-md px-2 py-1 ${billingPeriod === period.id ? "bg-gold/10 ring-1 ring-gold/30" : "bg-background/50"}`}>
                <span className="text-[10px] text-muted-foreground">{period.label}{getBillingDiscount(plan, period.id) > 0 ? ` · -${getBillingDiscount(plan, period.id)}%` : ""}</span>
                <span className="text-xs font-bold">{formatBRL(getBillingPrice(plan, period.id))}</span>
              </div>)}
              <p className="text-[9px] text-muted-foreground">Valores totais por ciclo. Anual: 40% de desconto nos planos gerais; condições empresariais conforme o plano.</p>
            </div> : <p className="my-2 text-xl font-bold">Grátis</p>}
            <ul className="mb-2 space-y-1.5">{plan.features.map((feature) => <li key={feature} className="flex gap-1.5 text-[11px] leading-4"><Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />{feature}</li>)}</ul>
            <span className="mt-auto pt-1 text-xs font-medium text-gold">Detalhes completos →</span>
          </a>
          {plan.price ? <div className="mt-2"><SubscribeButton plan={plan} billingPeriod={billingPeriod} /></div> : <Button asChild variant="outline" size="sm" className="mt-2 w-full"><Link to="/">Começar grátis</Link></Button>}
          {plan.price > 0 && <Button asChild variant="ghost" size="sm" className="mt-0.5 w-full text-xs"><a href="https://wa.me/5528999038527" target="_blank" rel="noreferrer"><MessageCircle className="me-1 h-3.5 w-3.5" />Personalizar</a></Button>}
        </article>)}
      </div>
      <p className="mx-auto mt-2 shrink-0 max-w-3xl text-center text-[10px] leading-4 text-muted-foreground">Assinaturas recorrentes via Asaas: cartão, Pix ou boleto. Pix Automático pode ser oferecido em contas elegíveis. O plano é liberado somente após confirmação do pagamento por webhook.</p>
    </div>
  </main>;
}
