import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Check, Loader2, MessageCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PLAN_CATALOG, formatBRL } from "@/lib/plan-catalog";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/plans")({
  head: () => ({ meta: [{ title: "Planos Chequetto" }, { name: "description", content: "Conheça os planos Chequetto e descubra em detalhes como a IA pode ajudar sua rotina, estudos, família e trabalho." }] }),
  component: Plans,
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
  family: {
    headline: "Mais tranquilidade, organização e economia para toda a família",
    intro: "Transforme a Chequetto em uma parceira para cuidar do planejamento da casa, compromissos, alimentação, compras, aprendizado e momentos em família.",
    sections: [
      { title: "Casa e rotina em ordem", items: ["Organize agendas, compromissos e eventos familiares", "Crie listas de tarefas e divisão de atividades domésticas", "Planeje a semana, férias, passeios e celebrações", "Prepare checklists para viagens, escola e ocasiões especiais"] },
      { title: "Economia e compras inteligentes", items: ["Monte orçamento doméstico e acompanhe categorias de gastos", "Organize listas de mercado para evitar compras esquecidas", "Compare opções e custo-benefício a partir dos dados que você fornecer", "Planeje refeições com foco em aproveitar ingredientes e reduzir desperdício", "Crie metas de economia e planos para despesas futuras"] },
      { title: "Alimentação e planejamento", items: ["Sugestões de cardápios semanais conforme preferências", "Receitas com o que já existe na geladeira ou despensa", "Lista de ingredientes organizada por setor do mercado", "Ideias para marmitas, lanches e refeições de ocasiões especiais"] },
      { title: "Estudos, cursos e desenvolvimento", items: ["Ajude a organizar estudos, tarefas e horários de cada pessoa", "Explique temas escolares e crie exercícios de prática", "Monte roteiros de aprendizado e planos para cursos", "Sugira atividades criativas, leitura e projetos educativos"] },
      { title: "Eventos e momentos especiais", items: ["Planeje aniversários, festas, encontros e datas comemorativas", "Crie ideias de decoração, convites, jogos e programação", "Organize orçamento, lista de convidados e checklist", "Sugira passeios e atividades de acordo com preferências e orçamento"] },
      { title: "Bem-estar e comunicação", items: ["Ajude a organizar pausas, lazer e rotina equilibrada", "Sugira atividades para fazer juntos e ideias para fortalecer convivência", "Prepare mensagens, combinados e conversas com respeito", "Organize informações e perguntas para levar a profissionais quando necessário"] },
    ],
  },
  "smart-home": {
    headline: "Simplifique sua casa conectada",
    intro: "Orientação para configurar dispositivos compatíveis, entender conexões, planejar automações e resolver problemas comuns, sempre respeitando compatibilidade e acesso autorizado.",
    sections: [
      { title: "Configuração e compatibilidade", items: ["Orientação passo a passo para dispositivos e aplicativos compatíveis", "Ajuda para identificar requisitos de rede, hub e conexão", "Organize seus aparelhos por cômodo e finalidade"] },
      { title: "Rotinas e automações", items: ["Planeje rotinas para iluminação, conforto e segurança", "Sugira automações por horário, presença ou condições quando suportadas", "Crie instruções e cenários para configurar no sistema compatível"] },
      { title: "Diagnóstico e economia", items: ["Checklist para problemas de conexão e funcionamento", "Ideias para uso mais eficiente de energia", "Ajuda para documentar dispositivos, configurações e manutenção"] },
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

function SubscribeButton({ plan }: { plan: (typeof PLAN_CATALOG)[number] }) {
  const [busy, setBusy] = useState(false);
  async function subscribe() {
    if (busy) return;
    setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session || data.session.user.is_anonymous) {
        window.location.assign("/auth");
        return;
      }
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ plan: plan.dbPlan }),
      });
      const result = await response.json().catch(() => ({})) as { checkoutUrl?: string; error?: string };
      if (!response.ok || !result.checkoutUrl) {
        const message = result.error === "onboarding_required"
          ? "Conclua seu cadastro com nome e idade antes de contratar um plano."
          : result.error === "payment_not_configured"
            ? "O pagamento ainda não está configurado no servidor."
            : "Não foi possível iniciar o pagamento. Tente novamente.";
        toast.error(message);
        return;
      }
      window.location.assign(result.checkoutUrl);
    } catch {
      toast.error("Não foi possível conectar ao pagamento. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return <Button onClick={subscribe} disabled={busy} className="w-full">
    {busy ? <><Loader2 className="me-2 h-4 w-4 animate-spin" />Preparando checkout...</> : "Assinar com cartão"}
  </Button>;
}

function Plans() {
  const query = typeof window === "undefined" ? null : new URLSearchParams(window.location.search);
  const detailId = query?.get("detail");
  const selectedPlan = PLAN_CATALOG.find((plan) => plan.id === detailId);
  const detail = selectedPlan ? PLAN_DETAILS[selectedPlan.id] : undefined;
  const paymentState = query?.get("payment");

  if (selectedPlan && detail) {
    return <main className="min-h-screen px-4 py-8 md:px-8">
      <div className="mx-auto max-w-5xl">
        <Button asChild variant="ghost" className="mb-6"><Link to="/plans"><ArrowLeft className="me-2 h-4 w-4" />Voltar para todos os planos</Link></Button>
        <header className={`mb-8 rounded-2xl border p-6 md:p-10 ${selectedPlan.id === "family" ? "border-gold bg-gradient-to-br from-gold/15 via-card to-card shadow-glow" : "bg-card"}`}>
          {selectedPlan.id === "family" && <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-gold px-3 py-1 text-xs font-bold text-background"><Sparkles className="h-4 w-4" />PLANO RECOMENDADO</div>}
          <p className="text-xs uppercase tracking-[0.22em] text-gold">Chequetto · Plano {selectedPlan.name}</p>
          <h1 className="mt-2 text-3xl font-semibold md:text-5xl">{detail.headline}</h1>
          <p className="mt-4 max-w-3xl text-muted-foreground md:text-lg">{detail.intro}</p>
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
            <p className="text-3xl font-bold md:text-4xl">{formatBRL(selectedPlan.price)}<span className="text-base font-normal text-muted-foreground">{selectedPlan.price ? "/mês" : ""}</span></p>
            {selectedPlan.price ? <div className="w-full max-w-sm"><SubscribeButton plan={selectedPlan} /></div> : <Button asChild className="w-full max-w-sm"><Link to="/">Começar grátis</Link></Button>}
            <Button asChild variant="outline"><a href="https://wa.me/5528999038527" target="_blank" rel="noreferrer"><MessageCircle className="me-2 h-4 w-4" />Personalizar este plano</a></Button>
          </div>
        </header>
        <div className="grid gap-5 md:grid-cols-2">
          {detail.sections.map((section) => <section key={section.title} className="rounded-xl border bg-card p-5 md:p-6">
            <h2 className="mb-4 text-xl font-semibold text-gold">{section.title}</h2>
            <ul className="space-y-3">{section.items.map((item) => <li key={item} className="flex gap-3 text-sm leading-6 md:text-base"><Check className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />{item}</li>)}</ul>
          </section>)}
        </div>
        <p className="mt-8 text-center text-xs leading-6 text-muted-foreground">Recursos, ações externas, integrações e automações dependem de disponibilidade técnica, compatibilidade e autorização. Personalizações podem exigir avaliação e orçamento prévios. Assinatura mensal recorrente pelo checkout do Asaas; o plano é liberado após confirmação do pagamento.</p>
      </div>
    </main>;
  }

  return <main className="min-h-screen px-3 py-5 md:px-6 md:py-6">
    <div className="mx-auto max-w-[1500px]">
      <Button asChild variant="ghost" className="mb-3"><Link to="/"><ArrowLeft className="me-2 h-4 w-4" />Voltar</Link></Button>
      {paymentState === "processing" && <p role="status" className="mx-auto mb-4 max-w-3xl rounded-lg border p-4 text-center text-sm">Estamos aguardando a confirmação segura do Asaas. Seu plano será liberado após a confirmação do pagamento.</p>}
      {paymentState === "canceled" && <p role="status" className="mx-auto mb-4 max-w-3xl rounded-lg border p-4 text-center text-sm">Checkout cancelado. Nenhum plano foi ativado.</p>}
      {paymentState === "expired" && <p role="status" className="mx-auto mb-4 max-w-3xl rounded-lg border p-4 text-center text-sm">Checkout expirado. Você pode iniciar uma nova contratação.</p>}
      <header className="mx-auto mb-5 max-w-3xl text-center">
        <p className="mb-2 text-xs uppercase tracking-[0.25em] text-gold">Chequetto · Planos</p>
        <h1 className="font-display text-3xl font-semibold md:text-4xl">Escolha o assistente ideal para sua vida</h1>
        <p className="mt-2 text-sm text-muted-foreground">Clique em qualquer plano para conhecer todas as vantagens.</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {PLAN_CATALOG.map((plan) => <article key={plan.id} className={`flex flex-col rounded-xl border bg-card p-4 transition hover:-translate-y-0.5 hover:border-gold hover:shadow-lg ${plan.id === "family" ? "border-gold ring-1 ring-gold/30" : "border-border"}`}>
          {plan.id === "family" && <div className="mb-2 inline-flex w-fit items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[11px] font-bold text-background"><Sparkles className="h-3.5 w-3.5" />RECOMENDADO</div>}
          <a href={`/plans?detail=${plan.id}`} className="flex flex-1 flex-col rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
            <h2 className="text-lg font-semibold">{plan.name}</h2>
            <p className="mt-1 min-h-10 text-xs leading-5 text-muted-foreground">{plan.description}</p>
            <p className="my-3 text-2xl font-bold">{formatBRL(plan.price)}<span className="text-xs font-normal text-muted-foreground">{plan.price ? "/mês" : ""}</span></p>
            <ul className="mb-3 space-y-2">{plan.features.map((feature) => <li key={feature} className="flex gap-2 text-xs leading-5"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />{feature}</li>)}</ul>
            <span className="mt-auto pt-2 text-sm font-medium text-gold">Ver todos os benefícios →</span>
          </a>
          {plan.price ? <div className="mt-3"><SubscribeButton plan={plan} /></div> : <Button asChild variant="outline" className="mt-3 w-full"><Link to="/">Começar grátis</Link></Button>}
          <Button asChild variant="ghost" size="sm" className="mt-1 w-full"><a href="https://wa.me/5528999038527" target="_blank" rel="noreferrer"><MessageCircle className="me-2 h-4 w-4" />Personalizar plano</a></Button>
        </article>)}
      </div>
      <p className="mx-auto mt-5 max-w-3xl text-center text-xs leading-5 text-muted-foreground">Assinatura mensal recorrente pelo checkout seguro do Asaas. A criação do checkout não ativa o plano; a liberação depende da confirmação do pagamento por webhook. Ambiente Sandbox durante a validação.</p>
    </div>
  </main>;
}
