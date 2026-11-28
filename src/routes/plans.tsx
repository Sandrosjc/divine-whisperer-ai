import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Check, Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { PLAN_CATALOG, formatBRL } from "@/lib/plan-catalog";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/plans")({
  head: () => ({ meta: [{ title: "Planos Chequetto" }, { name: "description", content: "Conheça os planos do Chequetto e escolha a assistência ideal para você." }] }),
  component: Plans,
});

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
  return <Button onClick={subscribe} disabled={busy} variant={plan.id === "family" ? "default" : "outline"} className="w-full">
    {busy ? <><Loader2 className="me-2 h-4 w-4 animate-spin" />Preparando checkout...</> : "Assinar com cartão"}
  </Button>;
}

function Plans() {
  const paymentState = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("payment");
  return <main className="min-h-screen px-4 py-8 md:px-8">
    <div className="mx-auto max-w-7xl">
      <Button asChild variant="ghost" className="mb-8"><Link to="/"><ArrowLeft className="me-2 h-4 w-4" />Voltar</Link></Button>
      {paymentState === "processing" && <p role="status" className="mx-auto mb-6 max-w-3xl rounded-lg border p-4 text-center text-sm">Recebemos seu retorno do checkout. Estamos aguardando a confirmação segura do Asaas; seu plano será liberado somente após a confirmação do pagamento.</p>}
      {paymentState === "canceled" && <p role="status" className="mx-auto mb-6 max-w-3xl rounded-lg border p-4 text-center text-sm">O checkout foi cancelado. Nenhum plano foi ativado.</p>}
      {paymentState === "expired" && <p role="status" className="mx-auto mb-6 max-w-3xl rounded-lg border p-4 text-center text-sm">O checkout expirou. Você pode iniciar uma nova contratação quando quiser.</p>}
      <header className="mx-auto mb-10 max-w-3xl text-center">
        <p className="mb-3 text-xs uppercase tracking-[0.25em] text-gold">Chequetto</p>
        <h1 className="font-display text-4xl font-semibold md:text-5xl">Um assistente especializado para cada necessidade</h1>
        <p className="mt-4 text-muted-foreground">Todos os planos têm uma IA orientada à sua finalidade. Casa Inteligente e Empresa contam com assistência sempre que necessário, conforme os recursos e o escopo contratado.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {PLAN_CATALOG.map((plan) => <article key={plan.id} className={`flex flex-col rounded-xl border bg-card p-5 ${plan.id === "family" ? "border-gold shadow-lg" : "border-border"}`}>
          <div className="mb-4"><h2 className="text-xl font-semibold">{plan.name}</h2><p className="mt-2 min-h-10 text-sm text-muted-foreground">{plan.description}</p></div>
          <p className="mb-5 text-3xl font-semibold">{formatBRL(plan.price)}<span className="text-sm font-normal text-muted-foreground">{plan.price ? "/mês" : ""}</span></p>
          <ul className="mb-6 flex-1 space-y-3">{plan.features.map((feature) => <li key={feature} className="flex gap-2 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{feature}</li>)}</ul>
          <p className="mb-4 text-xs text-muted-foreground">Personalizar meu plano: solicitação sujeita à avaliação técnica e orçamento prévio.</p>
          {plan.price ? <SubscribeButton plan={plan} /> : <Button asChild variant="outline" className="w-full"><Link to="/">Começar grátis</Link></Button>}
          <Button asChild variant="ghost" size="sm" className="mt-2 w-full"><a href="https://wa.me/5528999038527" target="_blank" rel="noreferrer"><MessageCircle className="me-2 h-4 w-4" />Personalizar meu plano</a></Button>
        </article>)}
      </div>
      <p className="mx-auto mt-8 max-w-3xl text-center text-xs leading-6 text-muted-foreground">Assinatura mensal recorrente pelo cartão de crédito via checkout seguro do Asaas. A criação do checkout não ativa o plano; a liberação depende da confirmação do pagamento por webhook. Ambiente Sandbox durante a validação.</p>
    </div>
  </main>;
}
