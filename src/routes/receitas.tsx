import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, ChefHat, Loader2, LockKeyhole, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

type Period = "monthly" | "quarterly" | "annual";
const prices: Record<Period, { label: string; amount: number; monthly: string; note: string }> = {
  monthly: { label: "Mensal", amount: 29.9, monthly: "R$ 29,90/mês", note: "Cobrança mensal" },
  quarterly: { label: "Trimestral", amount: 69.9, monthly: "R$ 23,30/mês", note: "R$ 69,90 a cada 3 meses" },
  annual: { label: "Anual", amount: 228, monthly: "R$ 19,00/mês", note: "R$ 228,00 a cada 12 meses" },
};
const benefits = [
  "Receitas, cardápios e planejamento inteligente da cozinha",
  "Administração da casa, orçamento, compras e despesas",
  "Planos para restaurantes e pequenos negócios",
  "Controle assistido de estoque, custos, compras e desperdício",
  "Estratégias para buscar economias de 30% a 60% em despesas selecionadas — sem garantia de resultado",
  "Aplicativo de apoio à cozinha e super e-book exclusivo",
];

export const Route = createFileRoute("/receitas")({
  head: () => ({
    meta: [
      { title: "Chequetto Receitas — Cozinha, Casa e Negócios em uma IA" },
      { name: "description", content: "Receitas, administração da casa, economia doméstica e apoio a restaurantes e pequenos negócios em uma só assistente inteligente." },
      { property: "og:title", content: "Chequetto Receitas" },
      { property: "og:url", content: "https://www.chequetto.online/receitas" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/receitas" }],
  }),
  component: RecipesPage,
});

function RecipesPage() {
  const [period, setPeriod] = useState<Period>("annual");
  const [fullName, setFullName] = useState("");
  const [cpf, setCpf] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [activePlan, setActivePlan] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checkoutReady, setCheckoutReady] = useState(false);
  const [checkingCheckout, setCheckingCheckout] = useState(true);
  const [paymentStatus, setPaymentStatus] = useState<"processing" | "canceled" | null>(null);

  useEffect(() => {
    let alive = true;
    void fetch("/api/billing/recipes-status", { cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<{ enabled?: boolean }> : Promise.reject(new Error("status_unavailable")))
      .then((result) => { if (alive) setCheckoutReady(result.enabled === true); })
      .catch(() => { if (alive) setCheckoutReady(false); })
      .finally(() => { if (alive) setCheckingCheckout(false); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const payment = new URLSearchParams(window.location.search).get("payment");
    if (payment === "processing" || payment === "canceled") setPaymentStatus(payment);
    let alive = true;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!alive || !data.session || data.session.user.is_anonymous) return;
      setSignedIn(true);
      const { data: profile } = await supabase.from("profiles").select("full_name,plan").eq("id", data.session.user.id).maybeSingle();
      if (!alive) return;
      setFullName(profile?.full_name ?? "");
      setActivePlan(profile?.plan === "recipes_plus");
      if (profile?.plan === "recipes_plus") setPaymentStatus(null);
    })();
    return () => { alive = false; };
  }, []);

  function startFree() {
    if (!signedIn) {
      window.location.assign("/auth?next=recipes");
      return;
    }
    sessionStorage.setItem("chq-vertical", "recipes");
    sessionStorage.setItem("chq-next", "recipes");
    window.location.assign("/chat");
  }

  async function subscribe() {
    if (busy) return;
    if (!signedIn) {
      window.location.assign("/auth?next=recipes");
      return;
    }
    const document = cpf.replace(/\D/g, "");
    if (fullName.trim().split(/\s+/).filter(Boolean).length < 2) {
      toast.error("Informe seu nome completo.");
      return;
    }
    if (document.length !== 11 && document.length !== 14) {
      toast.error("Informe um CPF ou CNPJ válido.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Sua sessão expirou. Entre novamente.");
      const response = await fetch("/api/billing/recipes-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ billingPeriod: period, cpfCnpj: document, fullName: fullName.trim() }),
      });
      const result = await response.json().catch(() => ({})) as { paymentUrl?: string; error?: string };
      if (!response.ok || !result.paymentUrl) {
        if (result.error === "onboarding_required") {
          sessionStorage.setItem("chq-next", "recipes");
          window.location.assign("/onboarding");
          return;
        }
        if (result.error === "recipes_payment_not_configured") throw new Error("A contratação está preparada, mas o Asaas Sandbox ainda precisa ser configurado para testes.");
        if (result.error === "first_payment_not_ready") throw new Error("A primeira cobrança ainda está sendo criada pelo Asaas. Aguarde alguns instantes e tente novamente.");
        throw new Error("Não foi possível iniciar a contratação. Tente novamente.");
      }
      window.location.assign(result.paymentUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao iniciar pagamento.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0b1018] text-white">
      <header className="border-b border-white/10 px-5 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <a href="/" className="font-display text-xl font-semibold">Chequetto <span className="text-[#d4af37]">Receitas</span></a>
          <a href="/plans" className="text-sm text-slate-400 hover:text-white">Outros planos Chequetto</a>
        </div>
      </header>
      <section className="mx-auto max-w-5xl px-5 py-12 md:py-16">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d4af37]/40 bg-[#d4af37]/10 text-[#f7d978]"><ChefHat size={28}/></div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#f7d978]">Uma assinatura. Muito mais possibilidades.</p>
          <h1 className="mt-4 text-4xl font-bold leading-tight md:text-6xl">Sua cozinha, sua casa e seu negócio mais organizados.</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-300">Receitas inteligentes, economia doméstica e apoio à gestão de restaurantes e pequenos negócios — tudo com a Chequetto.</p>
        </div>

        <section className="mx-auto mt-10 grid max-w-4xl gap-6 overflow-hidden rounded-3xl border border-[#d4af37]/35 bg-[#111a26] p-4 md:grid-cols-[1.15fr_.85fr] md:p-6">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#f7d978]"><ChefHat size={17}/> RECEITA EM DESTAQUE</div>
            <div className="aspect-video overflow-hidden rounded-2xl bg-black">
              <iframe className="h-full w-full" src="https://www.youtube-nocookie.com/embed/ZA2Lf61cF1M" title="Pizza de frigideira — Chequetto Receitas" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
            </div>
            <a className="mt-3 inline-flex text-sm font-semibold text-[#f7d978] underline underline-offset-4" href="https://www.youtube.com/watch?v=ZA2Lf61cF1M" target="_blank" rel="noreferrer">Assistir também no YouTube ↗</a>
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#f7d978]">Do vídeo para a sua cozinha</p>
            <h2 className="mt-2 text-2xl font-bold leading-tight">Pizza de frigideira: rápida, prática e sem sovar.</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">Veja o preparo e peça ao Chef Chequetto para organizar os ingredientes, ajustar as quantidades para o número de pessoas e orientar cada etapa. Se o vídeo não fornecer algum detalhe, o Chef vai pedir a informação em vez de inventar medidas.</p>
            <Button onClick={() => {
              sessionStorage.setItem("chq-vertical", "recipes");
              sessionStorage.setItem("chq-next", "recipes");
              sessionStorage.setItem("chq-prompt", "Quero preparar a pizza de frigideira deste vídeo: https://www.youtube.com/watch?v=ZA2Lf61cF1M. Ative o modo Chef de Cozinha, ajude com ingredientes, medidas e quantidades para o número de pessoas. Não invente informações que não conseguir confirmar.");
              window.location.assign("/chat");
            }} className="mt-5 bg-[#d4af37] font-bold text-[#171717] hover:bg-[#f7d978]">Conversar com o Chef Chequetto</Button>
          </div>
        </section>
        <div className="mx-auto mt-10 grid max-w-4xl gap-3 md:grid-cols-2">
          {benefits.map((item) => <div key={item} className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-6 text-slate-200"><Check className="mt-0.5 shrink-0 text-[#f7d978]" size={18}/>{item}</div>)}
        </div>

        <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-[#d4af37]/35 bg-[#d4af37]/[0.06] p-5 text-center">
          <p className="text-sm font-semibold text-[#f7d978]">Experimente gratuitamente com limite diário.</p>
          <p className="mt-1 text-sm text-slate-300">Use a Chequetto sem pagar para conhecer a experiência. Ao atingir o limite gratuito, você poderá voltar no dia seguinte ou escolher a assinatura completa.</p>
          <Button onClick={startFree} className="mt-4 bg-[#d4af37] font-bold text-[#171717] hover:bg-[#f7d978]">{activePlan ? "Abrir assistente Receitas" : signedIn ? "Experimentar gratuitamente" : "Criar conta e experimentar grátis"}</Button>
        </div>

        <section id="assinar" className="mx-auto mt-12 max-w-3xl rounded-3xl border border-[#d4af37]/45 bg-[#111a26] p-6 shadow-2xl md:p-9">
          {paymentStatus && <div role="status" className="mb-5 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/10 p-4 text-center text-sm text-[#f7d978]">{paymentStatus === "processing" ? "Pagamento encaminhado. Estamos aguardando a confirmação do Asaas; seu acesso será liberado automaticamente após a confirmação." : "O pagamento foi cancelado. Nenhuma assinatura foi ativada. Você pode escolher um plano novamente quando quiser."} {paymentStatus === "processing" && <button type="button" onClick={() => window.location.reload()} className="ml-2 underline underline-offset-4">Verificar acesso</button>}</div>}
          <div className="text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#d4af37]/15 px-3 py-1 text-xs font-semibold text-[#f7d978]"><Sparkles size={14}/>ACESSO COMPLETO</div>
            <h2 className="mt-4 text-3xl font-bold">Não fique só nas receitas. Tenha tudo em suas mãos.</h2>
            <p className="mt-2 text-sm text-slate-300">Escolha seu plano exclusivo Chequetto Receitas.</p>
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {(Object.entries(prices) as [Period, typeof prices[Period]][]).map(([id, item]) => <button key={id} type="button" onClick={() => setPeriod(id)} className={`rounded-xl border p-4 text-left transition ${period === id ? "border-[#f7d978] bg-[#d4af37]/15" : "border-white/10 bg-white/[0.02] hover:border-white/30"}`} aria-pressed={period === id}>
              <span className="block text-sm font-semibold text-slate-200">{item.label}</span>
              <span className="mt-2 block text-2xl font-bold text-[#f7d978]">{item.monthly}</span>
              <span className="mt-1 block text-xs text-slate-400">{item.note}</span>
              {id === "annual" && <span className="mt-3 inline-block rounded-full bg-[#d4af37] px-2 py-1 text-[10px] font-bold text-black">MAIOR ECONOMIA</span>}
            </button>)}
          </div>
          {signedIn && !activePlan && <div className="mx-auto mt-6 max-w-md space-y-3">
            <label className="block text-left text-xs text-slate-300">Nome completo do pagador<input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" className="mt-1 h-11 w-full rounded-lg border border-white/15 bg-[#0b1018] px-3 text-sm text-white" placeholder="Seu nome e sobrenome"/></label>
            <label className="block text-left text-xs text-slate-300">CPF ou CNPJ<input value={cpf} onChange={(e) => setCpf(e.target.value)} inputMode="numeric" autoComplete="off" className="mt-1 h-11 w-full rounded-lg border border-white/15 bg-[#0b1018] px-3 text-sm text-white" placeholder="Somente números ou com pontuação"/></label>
          </div>}
          <div className="mt-6 text-center">
            {activePlan ? <p className="font-semibold text-[#f7d978]">Sua assinatura Chequetto Receitas está ativa. <a className="underline" href="/chat">Abrir assistente</a></p> : <Button onClick={subscribe} disabled={busy || checkingCheckout || !checkoutReady} className="h-12 w-full max-w-md bg-[#d4af37] text-base font-bold text-[#171717] hover:bg-[#f7d978]">{busy || checkingCheckout ? <><Loader2 className="mr-2 animate-spin" size={18}/>{busy ? "Preparando pagamento..." : "Verificando pagamento..."}</> : !checkoutReady ? "Pagamento em homologação" : signedIn ? "Assinar e liberar tudo" : "Criar conta para assinar"}</Button>}
            <p className="mt-3 text-xs text-slate-400">Pagamento recorrente pelo Asaas. Acesso completo liberado após confirmação do pagamento.</p>
            {!checkingCheckout && !checkoutReady && <p className="mt-2 text-xs text-[#f7d978]">O pagamento está em homologação no Sandbox. O acesso gratuito continua disponível; a contratação será liberada após os testes.</p>}
            <p className="mt-2 text-xs text-slate-500">O plano é exclusivo desta página e não altera os planos gerais do Chequetto.</p>
          </div>
          <div className="mt-5 text-center"><a href="/ebook-receitas" className="text-sm font-semibold text-[#f7d978] underline underline-offset-4">Conheça o super e-book incluído</a></div>
        </section>
        <footer className="mt-10 text-center text-xs text-slate-500"><LockKeyhole className="mr-1 inline" size={12}/> Seus dados e pagamentos são tratados em ambiente protegido.</footer>
      </section>
    </main>
  );
}
