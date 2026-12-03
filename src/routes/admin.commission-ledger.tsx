import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getAffiliateCommissionLedger } from "@/lib/admin-commission.functions";

export const Route = createFileRoute("/admin/commission-ledger")({
  head: () => ({ meta: [{ title: "Livro de comissões | Chequetto" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: CommissionLedgerPage,
});

function CommissionLedgerPage() {
  const load = useServerFn(getAffiliateCommissionLedger);
  const query = useQuery({ queryKey: ["admin-affiliate-commission-ledger"], queryFn: () => load(), staleTime: 30_000 });
  const money = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
  const date = (v: string | null) => v ? new Date(v).toLocaleString("pt-BR") : "—";

  if (query.isLoading) return <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Carregando comissões protegidas…</div>;
  if (query.isError || !query.data) return <div role="alert" className="rounded-xl border border-destructive/40 bg-card p-6 text-sm">Não foi possível carregar o livro de comissões. Verifique sua autorização administrativa.</div>;
  if (!query.data.configured) return <div className="space-y-2 rounded-xl border bg-card p-6"><h1 className="text-xl font-semibold">Livro financeiro de afiliados</h1><p className="text-sm text-muted-foreground">A estrutura ainda não foi criada no Supabase. Aplique a migration 20261203190000_affiliate_commission_ledger.sql para ativar esta área.</p></div>;

  const rows = query.data.commissions;
  const total = rows.filter(x => x.status !== "reversed").reduce((s, x) => s + Number(x.commission_amount), 0);
  const pending = rows.filter(x => x.status === "pending").reduce((s, x) => s + Number(x.commission_amount), 0);
  const paid = rows.filter(x => x.status === "paid").reduce((s, x) => s + Number(x.commission_amount), 0);
  const cards = [["Comissões registradas", String(rows.length)], ["Valor total válido", money(total)], ["Pendente", money(pending)], ["Pago", money(paid)]] as const;

  return <section className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Chequetto · Administração</p><h1 className="mt-2 text-3xl font-semibold">Livro financeiro de comissões</h1><p className="mt-2 text-sm text-muted-foreground">30% no primeiro pagamento confirmado e 10% nas renovações confirmadas.</p></div><button onClick={() => query.refetch()} className="rounded-lg border px-4 py-2 text-sm hover:border-gold">Atualizar</button></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value]) => <div key={label} className="rounded-xl border bg-card p-5"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold text-gold">{value}</p></div>)}</div>
    <div className="overflow-x-auto rounded-xl border"><table className="w-full text-left text-sm"><thead className="bg-muted/60 text-muted-foreground"><tr>{["Afiliado (ID)","Cliente indicado (ID)","Pagamento","Base","Taxa","Comissão","Status","Data"].map(h => <th key={h} className="whitespace-nowrap p-3 font-medium">{h}</th>)}</tr></thead><tbody>{rows.length ? rows.map(x => <tr key={x.id} className="border-t"><td className="p-3 font-mono text-xs">{x.affiliate_id}</td><td className="p-3 font-mono text-xs">{x.referred_user_id}</td><td className="p-3">{x.payment_kind === "first_payment" ? "Primeiro pagamento" : "Renovação"}</td><td className="p-3">{money(Number(x.payment_amount))}</td><td className="p-3">{Number(x.commission_rate) * 100}%</td><td className="p-3 font-medium">{money(Number(x.commission_amount))}</td><td className="p-3">{x.status}</td><td className="whitespace-nowrap p-3">{date(x.created_at)}</td></tr>) : <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">Nenhuma comissão financeira registrada ainda.</td></tr>}</tbody></table></div>
    <p className="text-xs text-muted-foreground">O registro é criado somente a partir de eventos de pagamento confirmados do Asaas, com indicação aprovada. Não inclui eventos antigos automaticamente. Reversões e pagamentos duplicados são tratados pela chave única do pagamento.</p>
  </section>;
}
