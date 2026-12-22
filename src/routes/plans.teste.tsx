import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, CreditCard, Gift, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/plans/teste")({ component: TrialChoicePage });

export function TrialChoicePage() {
  const [busy, setBusy] = useState<"trial" | "pay" | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [fullName, setFullName] = useState("");
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"PIX" | "BOLETO">("PIX");

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session || data.session.user.is_anonymous) {
        sessionStorage.setItem("chq-next", "trial-checkout");
        window.location.assign("/auth?next=trial-checkout");
        return;
      }
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", data.session.user.id).maybeSingle();
      if (active && profile?.full_name) setFullName(profile.full_name);
    })();
    return () => { active = false; };
  }, []);

  async function cancelTrial() {
    if (cancelBusy) return;
    setCancelBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session || data.session.user.is_anonymous) {
        window.location.assign("/auth?next=trial-checkout");
        return;
      }
      const response = await fetch("/api/billing/cancel-trial", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}` },
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        toast.error(result.error === "trial_subscription_not_found" ? "Não encontramos uma assinatura de teste ativa nesta conta." : "Não foi possível cancelar agora. Tente novamente.");
        return;
      }
      toast.success("Assinatura cancelada. Não haverá cobrança futura.");
    } catch {
      toast.error("Não foi possível conectar para cancelar.");
    } finally {
      setCancelBusy(false);
    }
  }

  async function start(kind: "trial" | "pay", method: "PIX" | "BOLETO" = paymentMethod) {
    if (busy) return;
    const name = fullName.trim().replace(/\s+/g, " ");
    const document = cpfCnpj.replace(/\D/g, "");
    if (name.split(" ").filter(Boolean).length < 2) {
      toast.error("Informe seu nome completo.");
      return;
    }
    if (document.length !== 11 && document.length !== 14) {
      toast.error("Informe um CPF ou CNPJ válido.");
      return;
    }
    setBusy(kind);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session || data.session.user.is_anonymous) {
        sessionStorage.setItem("chq-next", "trial-checkout");
        window.location.assign("/auth?next=trial-checkout");
        return;
      }
      const response = await fetch(kind === "trial" ? "/api/billing/trial-checkout" : "/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify(kind === "trial"
          ? { fullName: name, cpfCnpj: document }
          : { plan: "student", billingPeriod: "monthly", paymentMethod: method, fullName: name, cpfCnpj: document }),
      });
      const result = await response.json().catch(() => ({})) as { checkoutUrl?: string; paymentUrl?: string; error?: string };
      const destination = result.checkoutUrl ?? result.paymentUrl;
      if (!response.ok || !destination) {
        const errors: Record<string,string> = {
          trial_already_used: "Este teste grátis já foi utilizado nesta conta. Escolha o pagamento mensal.",
          onboarding_required: "Complete seu cadastro antes de continuar.",
          payment_not_configured: "Pagamento indisponível no momento.",
        };
        toast.error(errors[result.error ?? ""] ?? "Não foi possível iniciar. Confira os dados e tente novamente.");
        return;
      }
      window.location.assign(destination);
    } catch {
      toast.error("Não foi possível conectar ao pagamento.");
    } finally {
      setBusy(null);
    }
  }

  return <main className="min-h-screen bg-[#f5fbfa] px-4 py-8 text-[#243b3a]">
    <div className="mx-auto max-w-xl">
      <Link to="/plans" className="inline-flex items-center gap-2 text-sm font-semibold text-[#47716e] hover:text-[#1d7a78]"><ArrowLeft className="h-4 w-4" /> Voltar aos planos</Link>
      <section className="mt-6 rounded-3xl border border-[#dcebe9] bg-white p-6 shadow-[0_16px_50px_rgba(36,80,77,.08)] sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-[#1d7a78]">Chequetto · Plano mensal</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Como deseja começar?</h1>
        <p className="mt-2 text-sm leading-6 text-[#647b78]">Escolha pagar agora ou experimentar o Chequetto por 7 dias, sem cobrança inicial.</p>
        <div className="mt-4 rounded-xl border border-[#b9ddd7] bg-[#f3faf9] p-3 text-sm leading-5 text-[#425e5b]">
          Não possui cartão de crédito ou débito? Sem problemas! Você pode assinar diretamente por Pix ou Boleto bancário (sem o período de 7 dias grátis) e liberar seu acesso completo agora mesmo.
        </div>
        <div className="mt-4 grid gap-3">
          <div className="rounded-2xl border border-[#cfe5e2] bg-[#f3faf9] p-4">
            <div className="flex items-center gap-3"><span className="rounded-xl bg-white p-3 text-[#1d7a78]"><Gift className="h-5 w-5"/></span><div><h2 className="font-bold">7 dias grátis</h2><p className="text-xs text-[#647b78]">Cadastre seu cartão de crédito ou débito com segurança pelo Asaas.</p></div></div>
            <p className="mt-3 text-sm text-[#425e5b]">Hoje: <strong>R$ 0,00</strong>. Após 7 dias: <strong>R$ 39,90/mês</strong>, automaticamente no cartão. Cancele antes da primeira cobrança.</p>
            <Button className="mt-4 h-11 w-full bg-[#1d7a78] font-semibold text-white hover:bg-[#176765]" disabled={!!busy} onClick={() => void start("trial")}>{busy === "trial" ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <CreditCard className="mr-2 h-4 w-4"/>}Cadastrar cartão e testar grátis</Button>
          </div>
          <div className="rounded-2xl border border-[#b9ddd7] bg-white p-4">
            <div className="flex items-center gap-3"><span className="rounded-xl bg-[#f3f6f6] p-3 text-[#56716e]"><CreditCard className="h-5 w-5"/></span><div><h2 className="font-bold">Não possui cartão de crédito ou débito?</h2><p className="text-xs text-[#647b78]">Sem problemas! Assine diretamente por Pix ou Boleto, sem os 7 dias grátis.</p></div></div>
            <p className="mt-3 text-sm text-[#425e5b]"><strong>R$ 39,90 por mês.</strong> Escolha a forma de pagamento e libere seu acesso completo após a confirmação.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant={paymentMethod === "PIX" ? "default" : "outline"} className={paymentMethod === "PIX" ? "h-11 bg-[#1d7a78] font-semibold text-white hover:bg-[#176765]" : "h-11 border-[#b9d6d2] font-semibold text-[#1d7a78] hover:bg-[#f3faf9]"} disabled={!!busy} onClick={() => setPaymentMethod("PIX")}>Pix</Button>
              <Button variant={paymentMethod === "BOLETO" ? "default" : "outline"} className={paymentMethod === "BOLETO" ? "h-11 bg-[#1d7a78] font-semibold text-white hover:bg-[#176765]" : "h-11 border-[#b9d6d2] font-semibold text-[#1d7a78] hover:bg-[#f3faf9]"} disabled={!!busy} onClick={() => setPaymentMethod("BOLETO")}>Boleto bancário</Button>
            </div>
            <Button className="mt-3 h-11 w-full bg-[#1d7a78] font-semibold text-white hover:bg-[#176765]" disabled={!!busy} onClick={() => void start("pay", paymentMethod)}>{busy === "pay" ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}Assinar agora por {paymentMethod === "PIX" ? "Pix" : "Boleto"}</Button>
          </div>
        </div>
        <Button variant="link" className="mt-4 w-full text-xs text-[#718582] underline" disabled={cancelBusy} onClick={() => void cancelTrial()}>{cancelBusy ? "Cancelando..." : "Já cadastrou o cartão? Cancelar teste gratuito"}</Button>
        <p className="mt-2 flex items-center justify-center gap-2 text-center text-xs text-[#718582]"><ShieldCheck className="h-4 w-4"/> Pagamento processado com segurança pelo Asaas.</p>
      </section>
    </div>
  </main>;
}
