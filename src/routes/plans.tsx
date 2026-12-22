import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PLAN_CATALOG, formatBRL, getBillingPrice, getBillingMonths, type BillingPeriod } from "@/lib/plan-catalog";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/plans")({
  head: () => ({
    meta: [
      { title: "Assinatura Professora Clara | Chequetto" },
      { name: "description", content: "Assinatura única Chequetto com 7 dias grátis no cartão ou pagamento mensal por Pix, boleto ou cartão." },
      { property: "og:title", content: "Assinatura Professora Clara" },
      { property: "og:description", content: "Acesso completo à Professora Clara para ENEM e concursos públicos." },
      { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
      { property: "og:url", content: "https://www.chequetto.online/plans" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/plans" }],
  }),
  component: Plans,
});

function SubscribeButton({ plan, billingPeriod, label }: {
  plan: (typeof PLAN_CATALOG)[number];
  billingPeriod: BillingPeriod;
  label: string;
}) {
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

  async function startTrial() {
    if (busy) return;
    setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session || data.session.user.is_anonymous) {
        sessionStorage.setItem("chq-start-trial", "1");
        window.location.assign("/auth?next=trial");
        return;
      }
      const response = await fetch("/api/billing/start-trial", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}` },
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        if (result.error === "trial_already_used") {
          toast.info("Seu teste grátis já foi utilizado. Você pode assinar agora.");
          setOpen(true);
          return;
        }
        toast.error("Não foi possível iniciar o teste grátis. Confira seu cadastro e tente novamente.");
        return;
      }
      window.location.assign("/");
    } catch {
      toast.error("Não foi possível iniciar o teste grátis. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  async function subscribe(resume?: {
    paymentMethod?: "CREDIT_CARD" | "PIX" | "BOLETO";
    cpfCnpj?: string;
    fullName?: string;
  }) {
    if (busy) return;
    const selectedPaymentMethod = resume?.paymentMethod ?? paymentMethod;
    const document = (resume?.cpfCnpj ?? cpfCnpj).replace(/\D/g, "");
    const selectedFullName = (resume?.fullName ?? fullName).trim().replace(/\s+/g, " ");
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
        const params = new URLSearchParams({
          next: "checkout",
          plan: plan.dbPlan,
          planId: plan.id,
          billingPeriod,
          paymentMethod: selectedPaymentMethod,
        });
        window.location.assign(`/auth?${params.toString()}`);
        return;
      }

      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session.access_token}`,
        },
        body: JSON.stringify({
          plan: plan.dbPlan,
          billingPeriod,
          paymentMethod: selectedPaymentMethod,
          cpfCnpj: document,
          fullName: selectedFullName,
        }),
      });
      const result = await response.json().catch(() => ({})) as {
        checkoutUrl?: string;
        paymentUrl?: string;
        error?: string;
        details?: string;
      };
      const destination = result.checkoutUrl ?? result.paymentUrl;
      if (!response.ok || !destination) {
        if (result.details) {
          toast.error(result.details);
          return;
        }
        if (result.error === "onboarding_required") {
          window.location.assign("/onboarding?resumeCheckout=1");
          return;
        }
        const messages: Record<string, string> = {
          payment_not_configured: "O pagamento ainda não está configurado no servidor.",
          invalid_cpf_cnpj: "Confira o CPF ou CNPJ informado.",
          asaas_customer_lookup_failed: "Não foi possível consultar sua conta no Asaas. Tente novamente em instantes.",
          asaas_customer_create_failed: "O Asaas recusou o cadastro do pagador. Confira o nome completo e o CPF/CNPJ.",
          asaas_subscription_failed: "O Asaas não conseguiu criar a assinatura. Confira os dados e tente novamente.",
          first_payment_not_ready: "A assinatura foi criada, mas a primeira cobrança ainda está sendo preparada. Tente novamente em instantes ou fale com nosso atendimento.",
        };
        toast.error(messages[result.error ?? ""] ?? "Não foi possível iniciar o pagamento. Tente novamente.");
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
    if (new URLSearchParams(window.location.search).get("resumeCheckout") !== "1") return;
    try {
      const raw = sessionStorage.getItem("chq-pending-checkout");
      if (!raw) return;
      const pending = JSON.parse(raw) as {
        plan?: string;
        billingPeriod?: BillingPeriod;
        paymentMethod?: "CREDIT_CARD" | "PIX" | "BOLETO";
        cpfCnpj?: string;
        fullName?: string;
      };
      if (pending.plan !== plan.dbPlan || pending.billingPeriod !== billingPeriod) return;
      resumeStarted.current = true;
      setPaymentMethod(pending.paymentMethod ?? "PIX");
      setCpfCnpj(pending.cpfCnpj ?? "");
      setFullName(pending.fullName ?? "");
      const digits = (pending.cpfCnpj ?? "").replace(/\D/g, "");
      if (digits.length !== 11 && digits.length !== 14) {
        setOpen(true);
        return;
      }
      void subscribeRef.current(pending);
    } catch {
      toast.error("Não foi possível recuperar sua contratação. Escolha o pagamento novamente.");
    }
  }, [plan.dbPlan, billingPeriod]);

  return <>
    <Button type="button" onClick={() => setOpen(true)} disabled={busy}
      className="mt-2 h-9 w-full rounded-lg bg-[#1d7a78] font-semibold text-white shadow-sm hover:bg-[#176765]">
      {busy ? <><Loader2 className="me-2 h-4 w-4 animate-spin" />Preparando...</> : label}
    </Button>
    {open && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-3 sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) setOpen(false);
      }}>
      <section role="dialog" aria-modal="true" aria-labelledby={`payment-title-${plan.id}`}
        className="w-full max-h-[calc(100dvh-1.5rem)] max-w-2xl overflow-y-auto overscroll-contain rounded-3xl border-2 border-[#9bcac6] bg-white p-5 text-[#243b3a] shadow-[0_24px_80px_rgba(15,45,43,0.35)] sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1d7a78]">Chequetto · Contratação</p>
            <h2 id={`payment-title-${plan.id}`} className="mt-1 text-2xl font-extrabold">Como deseja pagar?</h2>
            <p className="text-sm font-medium text-slate-700">Professora Clara · {formatBRL(getBillingPrice(plan, billingPeriod))} por {billingPeriod === "monthly" ? "mês" : billingPeriod === "quarterly" ? "trimestre" : "ano"}</p>
          </div>
          <button type="button" aria-label="Fechar" disabled={busy} onClick={() => setOpen(false)}
            className="rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100">×</button>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {([
            ["CREDIT_CARD", "Cartão de crédito ou débito", "Cobrança recorrente ou pagamento automático no cartão."],
            ["PIX", "Pix", "Cobrança recorrente; Pix Automático pode ser oferecido pelo Asaas se a conta for elegível."],
            ["BOLETO", "Boleto bancário", "O Asaas gera os boletos de cada ciclo; o pagamento é feito pelo cliente."],
          ] as const).map(([value, methodLabel, description]) => <button key={value} type="button"
            onClick={() => setPaymentMethod(value)} aria-pressed={paymentMethod === value}
            className={`min-h-28 rounded-xl border-2 p-3 text-left transition ${paymentMethod === value ? "border-[#1d7a78] bg-[#e5f4f2] shadow-md" : "border-slate-300 bg-white hover:border-[#6fa9a4]"}`}>
            <span className="flex items-start gap-2 text-sm font-bold leading-5">
              <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${paymentMethod === value ? "border-[#1d7a78]" : "border-slate-400"}`}>
                {paymentMethod === value && <span className="h-2 w-2 rounded-full bg-[#1d7a78]" />}
              </span>
              {methodLabel}
            </span>
            <span className="mt-2 block pl-6 text-xs leading-4 text-slate-600">{value === "CREDIT_CARD" ? "Recorrência no cartão." : value === "PIX" ? "Pagamento por Pix." : "Pagamento por boleto."}</span>
          </button>)}
        </div>
        <p className="mt-3 rounded-lg bg-[#edf5f4] px-3 py-2 text-center text-sm font-medium leading-5 text-[#294c49]">Sem cartão? Pague direto por Pix ou Boleto (sem os 7 dias grátis).</p>
        <div className="mt-4">
          <label htmlFor={`full-name-${plan.id}`} className="mb-1 block text-sm font-bold">Nome completo do pagador</label>
          <input id={`full-name-${plan.id}`} type="text" autoComplete="name" required value={fullName}
            onChange={(event) => setFullName(event.target.value)} placeholder="Seu nome e sobrenome"
            className="mb-4 h-12 w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-base text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-[#1d7a78] focus:ring-2 focus:ring-[#1d7a78]/20" />
          <label htmlFor={`cpf-cnpj-${plan.id}`} className="mb-1 block text-sm font-bold">CPF ou CNPJ do pagador</label>
          <input id={`cpf-cnpj-${plan.id}`} inputMode="numeric" autoComplete="off" required maxLength={18}
            value={cpfCnpj} onChange={(event) => setCpfCnpj(event.target.value.replace(/[^0-9]/g, "").slice(0, 14))}
            placeholder="CPF com 11 ou CNPJ com 14 dígitos"
            className="h-12 w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-base text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-[#1d7a78] focus:ring-2 focus:ring-[#1d7a78]/20" />
          
        </div>
        {paymentMethod === "CREDIT_CARD" && <p className="mt-5 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 text-base font-bold leading-6 text-emerald-950">
          🛡️ Cobrança hoje: R$ 0,00.<br />
          Seus 7 dias grátis começam agora. A primeira cobrança de assinatura só ocorrerá daqui a 7 dias. Você pode cancelar a qualquer momento antes do prazo diretamente no painel e nada será cobrado.
        </p>}
        <div className="mt-5 flex gap-3">
          <Button type="button" variant="outline" className="flex-1" disabled={busy} onClick={() => setOpen(false)}>Voltar</Button>
          <Button type="button" className="h-12 flex-1 bg-[#176765] text-base font-bold text-white shadow-md hover:bg-[#105653]" disabled={busy} onClick={() => void subscribe()}>
            {busy ? <><Loader2 className="me-2 h-4 w-4 animate-spin" />Preparando...</> : paymentMethod === "CREDIT_CARD" ? "Iniciar 7 dias grátis (R$ 0,00 hoje)" : "Continuar para pagar"}
          </Button>
        </div>
        
      </section>
    </div>}
  </>;
}

function Plans() {
  const paymentState = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("payment");
  const plan = PLAN_CATALOG[1];
  const periods: { id: BillingPeriod; title: string; price: number; cycle: string; note: string; featured?: boolean }[] = [
    { id: "monthly", title: "Mensal", price: 39.90, cycle: "Cobrança mensal de R$ 39,90", note: "Flexibilidade para pagar mês a mês." },
    { id: "quarterly", title: "Trimestral", price: 35.90, cycle: "R$ 107,70 cobrados a cada 3 meses", note: "Equivale a R$ 35,90 por mês · economize 10%.", featured: true },
    { id: "annual", title: "Anual", price: 29.99, cycle: "R$ 359,88 cobrados a cada 12 meses", note: "Equivale a R$ 29,99 por mês · economize 25%." },
  ];

  return <main className="min-h-screen w-full overflow-visible bg-[#f6fbfa] px-3 py-2 pb-8 text-[#243b3a] sm:px-5 sm:py-3">
    <div className="mx-auto max-w-6xl">
      <header className="mx-auto max-w-4xl text-center">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#1d7a78]">Assinatura Chequetto</p>
        <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-[#203b39] sm:text-2xl">Professora Clara</h1>
        <p className="mx-auto mt-1 max-w-3xl text-xs leading-4 text-[#617876]">
          Tenha acesso completo à Professora Clara: aulas passo a passo, plano de estudos personalizado,
          questões, simulados, correção orientativa de redação e acompanhamento da sua evolução para o ENEM e concursos.
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <Link to="/" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#1d7a78] bg-white px-4 py-2 text-sm font-bold text-[#176765] transition hover:bg-[#edf7f6]">
            Voltar
          </Link>
          <Link to="/" className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#1d7a78] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#176765]">
            Falar com a Clara
          </Link>
          <a href="https://wa.me/5528999038527?text=Ol%C3%A1%21%20Gostaria%20de%20conhecer%20os%20planos%20da%20Tutora%20Clara%20para%20minha%20escola%20ou%20cursinho." target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#1eb857]">
            Falar com o comercial pelo WhatsApp
          </a>
        </div>
        <p className="mt-1 text-center text-xs text-[#617876]">Tire suas dúvidas diretamente com a Clara antes de assinar.</p>
      </header>

      {paymentState === "processing" && <p role="status" className="mx-auto mt-6 max-w-2xl rounded-xl border border-[#d5e8e6] bg-white p-3 text-center text-sm">Aguardando a confirmação do pagamento. Seu acesso será liberado após a confirmação.</p>}
      {paymentState === "canceled" && <p role="status" className="mx-auto mt-6 max-w-2xl rounded-xl border border-[#d5e8e6] bg-white p-3 text-center text-sm">Pagamento cancelado. Nenhuma cobrança foi confirmada.</p>}
      {paymentState === "expired" && <p role="status" className="mx-auto mt-6 max-w-2xl rounded-xl border border-[#d5e8e6] bg-white p-3 text-center text-sm">A sessão de pagamento expirou. Escolha uma opção para continuar.</p>}

      <section aria-label="Planos individuais e para escolas" id="assinaturas" className="mt-2 scroll-mt-3">
        <h2 className="mb-2 text-center text-base font-extrabold text-[#203b39]">Escolha seu plano e assine</h2>
        <div className="grid items-stretch gap-3 md:grid-cols-2 xl:grid-cols-4">
        <article className="relative order-4 flex flex-col rounded-xl border border-[#b9ddd7] bg-white p-3 shadow-[0_5px_18px_rgba(36,80,77,0.06)]">
          <span className="mb-2 self-start rounded-full bg-[#e7f5f1] px-3 py-1 text-[10px] font-extrabold tracking-wider text-[#176765]">PLANO INSTITUCIONAL</span>
          <h2 className="text-xl font-extrabold text-[#203b39]">Chequetto Escola</h2>
          <p className="mt-2 flex items-baseline gap-1">
            <span className="text-3xl font-extrabold tracking-tight text-[#203b39]">R$ 490</span>
            <span className="text-sm text-[#718582]">/mês</span>
          </p>
          <p className="mt-1 min-h-8 text-xs leading-4 text-[#617876]">R$ 490 por mês, com identidade visual personalizada para a instituição.</p>
          <div className="my-2 h-px bg-[#e7f0ef]" />
          <ul className="mb-2 flex-1 space-y-1 text-xs leading-4 text-[#526966]">
            {["Logotipo da escola aplicado ao ambiente", "Alunos ilimitados", "Tutora de IA para apoiar professores e estudantes", "Aulas, atividades, exercícios e simulados", "Materiais pedagógicos e painel administrativo", "Atendimento comercial para a instituição"].map((feature) => <li key={feature} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1d7a78]" strokeWidth={2.5} /><span>{feature}</span></li>)}
          </ul>
          <Link to="/plans/teste" className="mt-2 inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-[#eaf4f2] px-3 py-2 text-center text-xs font-bold text-[#176765] transition hover:bg-[#dcefeb]">Experimente por sete dias grátis</Link>
          <a href="https://wa.me/5528999038527?text=Ol%C3%A1%21%20Quero%20conhecer%20o%20plano%20Chequetto%20Escola%20a%20partir%20de%20R%24%20490%20mensais." target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#25D366] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1eb857]">
            Solicitar plano pelo WhatsApp
          </a>
        </article>
        {periods.map((period) => {
          const total = getBillingPrice(plan, period.id);
          return <article key={period.id} className={`relative flex flex-col rounded-xl border bg-white p-3 shadow-[0_5px_18px_rgba(36,80,77,0.06)] ${period.featured ? "order-2 border-[#1d7a78] ring-2 ring-[#1d7a78]/20" : period.id === "monthly" ? "order-1 border-[#dceae8]" : "order-3 border-[#dceae8]"}`}>
            {period.featured && <span className="mb-3 self-start rounded-full bg-[#1d7a78] px-3 py-1 text-[10px] font-extrabold tracking-wider text-white">MAIS ESCOLHIDO</span>}
            <h2 className="text-xl font-extrabold text-[#203b39]">{period.title}</h2>
            <p className="mt-2 flex items-baseline gap-1">
              <span className="text-3xl font-extrabold tracking-tight text-[#203b39]">{formatBRL(period.price)}</span>
              <span className="text-sm text-[#718582]">/mês</span>
            </p>
            <p className="mt-1 min-h-8 text-xs leading-4 text-[#617876]">{period.note}</p>
            <p className="mt-1 text-xs font-semibold text-[#47716e]">{period.cycle}</p>
            <div className="my-2 h-px bg-[#e7f0ef]" />
            <ul className="mb-2 flex-1 space-y-1 text-xs leading-4 text-[#526966]">
              {["Acesso completo à Professora Clara", "Plano de estudos personalizado", "Questões e simulados", "Redação e acompanhamento da evolução"].map((feature) => <li key={feature} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1d7a78]" strokeWidth={2.5} /><span>{feature}</span></li>)}
            </ul>
            <Link to="/plans/teste" className="mt-2 inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-[#eaf4f2] px-3 py-2 text-center text-xs font-bold text-[#176765] transition hover:bg-[#dcefeb]">Experimente por sete dias grátis</Link>
            <SubscribeButton plan={plan} billingPeriod={period.id} label={period.id === "monthly" ? "Assinar mensalmente" : `Assinar ${period.title.toLowerCase()}`} />
          </article>;
        })}
        </div>
      </section>

      <p className="mx-auto mt-3 max-w-3xl text-center text-[11px] leading-4 text-[#718582]">
        O teste gratuito dura 7 dias e exige cartão de crédito ou débito. Após esse período, começa a cobrança mensal de R$ 39,90, conforme as condições apresentadas no checkout. Também é possível contratar diretamente por Pix, boleto ou cartão. As opções trimestral e anual são cobradas pelo valor integral do ciclo indicado.
      </p>
    </div>
  </main>;
}
