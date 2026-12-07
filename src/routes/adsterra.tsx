import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Download, RefreshCw, ShieldCheck, TrendingUp, MousePointerClick, Eye, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/adsterra")({
  head: () => ({ meta: [
    { title: "Relatórios Adsterra | Chequetto" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: AdsterraReports,
});

type ReportRow = Record<string, unknown>;
type ApiPayload = { data: unknown; error?: string; upstream_status?: number };
const localDate = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
const today = () => localDate(new Date());
const daysAgo = (days: number) => { const date = new Date(); date.setDate(date.getDate() - days); return localDate(date); };
const asRows = (value: unknown): ReportRow[] => {
  if (Array.isArray(value)) return value.filter((item): item is ReportRow => !!item && typeof item === "object" && !Array.isArray(item));
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    for (const key of ["items", "data", "stats", "results", "rows"]) {
      if (Array.isArray(object[key])) return asRows(object[key]);
    }
    if (Array.isArray(object["result"])) return asRows(object["result"]);
  }
  return [];
};
const numberFrom = (row: ReportRow, keys: string[]) => {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  }
  return 0;
};
const field = (row: ReportRow, keys: string[]) => {
  for (const key of keys) if (row[key] !== undefined && row[key] !== null) return String(row[key]);
  return "—";
};
const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
const integer = (value: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(value);
const percent = (value: number) => `${value.toFixed(2)}%`;

function AdsterraReports() {
  const [startDate, setStartDate] = useState(daysAgo(6));
  const [finishDate, setFinishDate] = useState(today());
  const [groupBy, setGroupBy] = useState("date");
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ start_date: startDate, finish_date: finishDate, group_by: groupBy });
      const response = await fetch("/api/admin/adsterra?" + query.toString(), { credentials: "same-origin", cache: "no-store" });
      if (response.status === 401) {
        window.location.assign("/admin-access");
        return;
      }
      const payload = await response.json() as ApiPayload;
      if (!response.ok) {
        const messages: Record<string, string> = {
          adsterra_api_not_configured: "A chave ADSTERRA_API_KEY ainda não foi configurada no ambiente do servidor.",
          adsterra_token_invalid: "A Adsterra recusou a chave. Confira o token de Publisher.",
          adsterra_token_expired: "O token da Adsterra expirou ou foi revogado. Gere outro token e atualize ADSTERRA_API_KEY.",
          adsterra_query_rejected: "A Adsterra não aceitou os parâmetros deste relatório.",
          adsterra_timeout: "A Adsterra demorou demais para responder. Tente atualizar.",
          adsterra_unavailable: "Não foi possível conectar à Adsterra neste momento.",
          invalid_date_range: "Confira as datas informadas.",
          date_range_too_large: "O período máximo por consulta é de 365 dias.",
        };
        throw new Error(messages[payload.error || ""] || "Não foi possível carregar os dados da Adsterra.");
      }
      setRows(asRows(payload.data));
      setReady(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao carregar o relatório.");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [startDate, finishDate, groupBy]);

  useEffect(() => { void load(); }, [load]);

  const totals = useMemo(() => rows.reduce<{ impressions: number; clicks: number; revenue: number }>((acc, row) => ({
    impressions: acc.impressions + numberFrom(row, ["impressions", "impression", "views"]),
    clicks: acc.clicks + numberFrom(row, ["clicks", "click"]),
    revenue: acc.revenue + numberFrom(row, ["revenue", "earnings", "income"]),
  }), { impressions: 0, clicks: 0, revenue: 0 }), [rows]);
  const ctr = totals.impressions ? totals.clicks / totals.impressions * 100 : 0;
  const csv = () => {
    const columns = ["date", "domain", "placement", "country", "placement_sub_id", "impressions", "clicks", "ctr", "cpm", "revenue"];
    const lines = [columns.join(","), ...rows.map(row => columns.map(key => JSON.stringify(row[key] ?? "")).join(","))];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `chequetto-adsterra-${startDate}-${finishDate}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return <main className="min-h-screen bg-background px-4 py-6 text-foreground sm:px-6 lg:px-8">
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={16}/> Voltar ao Chequetto</Link>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight">Relatórios Adsterra</h1>
          <p className="mt-1 text-sm text-muted-foreground">Painel privado de desempenho e receita de anúncios.</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs text-muted-foreground"><ShieldCheck size={15} className="text-emerald-500"/> Acesso administrativo protegido</div>
      </div>

      <section className="mt-7 rounded-2xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-xs text-muted-foreground">Data inicial<input type="date" value={startDate} max={finishDate} onChange={e=>setStartDate(e.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"/></label>
          <label className="grid gap-1 text-xs text-muted-foreground">Data final<input type="date" value={finishDate} min={startDate} max={today()} onChange={e=>setFinishDate(e.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"/></label>
          <label className="grid gap-1 text-xs text-muted-foreground">Agrupar por<select value={groupBy} onChange={e=>setGroupBy(e.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"><option value="date">Data</option><option value="domain">Site / domínio</option><option value="placement">Posicionamento</option><option value="country">País</option><option value="placement_sub_id">Sub ID</option></select></label>
          <Button onClick={()=>void load()} disabled={loading} className="h-10"><RefreshCw size={15} className={loading?"mr-2 animate-spin":"mr-2"}/>{loading?"Atualizando…":"Atualizar"}</Button>
          <Button variant="outline" onClick={csv} disabled={!rows.length} className="h-10"><Download size={15} className="mr-2"/>Exportar CSV</Button>
        </div>
      </section>

      {error && <div role="alert" className="mt-5 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">{error}</div>}

      <section className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric icon={<Eye size={18}/>} label="Impressões de anúncios" value={integer(totals.impressions)} />
        <Metric icon={<MousePointerClick size={18}/>} label="Cliques" value={integer(totals.clicks)} />
        <Metric icon={<TrendingUp size={18}/>} label="CTR médio" value={percent(ctr)} />
        <Metric icon={<DollarSign size={18}/>} label="Receita total (USD)" value={money(totals.revenue)} />
      </section>

      <section className="mt-5 overflow-hidden rounded-2xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-4">
          <div><h2 className="font-semibold">Detalhamento do relatório</h2><p className="mt-1 text-xs text-muted-foreground">{startDate} até {finishDate} · agrupado por {groupBy === "placement_sub_id" ? "Sub ID" : groupBy}</p></div>
          <span className="text-xs text-muted-foreground">{ready ? `${rows.length} registros` : "Aguardando dados"}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground"><tr>{[groupBy === "date" ? "Data" : groupBy === "domain" ? "Site / domínio" : groupBy === "placement" ? "Posicionamento" : groupBy === "country" ? "País" : "Sub ID","Impressões","Cliques","CTR","CPM","Receita USD"].map(label=><th key={label} className="px-4 py-3 font-medium">{label}</th>)}</tr></thead>
            <tbody className="divide-y">
              {rows.map((row,index)=><tr key={index} className="hover:bg-muted/30">
                <td className="px-4 py-3 font-medium">{field(row, groupBy === "date" ? ["date","day","datetime"] : groupBy === "domain" ? ["domain","domain_name","website"] : groupBy === "placement" ? ["placement","placement_name"] : groupBy === "country" ? ["country","country_name","geo"] : ["placement_sub_id","sub_id"])}</td>
                <td className="px-4 py-3 tabular-nums">{integer(numberFrom(row,["impressions","impression","views"]))}</td>
                <td className="px-4 py-3 tabular-nums">{integer(numberFrom(row,["clicks","click"]))}</td>
                <td className="px-4 py-3 tabular-nums">{percent(numberFrom(row,["ctr","CTR"]))}</td>
                <td className="px-4 py-3 tabular-nums">{money(numberFrom(row,["cpm","CPM"]))}</td>
                <td className="px-4 py-3 font-medium tabular-nums">{money(numberFrom(row,["revenue","earnings","income"]))}</td>
              </tr>)}
              {!loading && !error && rows.length===0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">Nenhum registro retornado para este período.</td></tr>}
              {loading && <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">Consultando a API oficial da Adsterra…</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">Observação: impressões são exibições de anúncios, não visitas únicas ao site. A API Publisher informa impressões, cliques, CTR, CPM e receita; os valores são apresentados conforme o retorno da Adsterra.</p>
    </div>
  </main>;
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="rounded-2xl border bg-card p-4"><div className="flex items-center gap-2 text-muted-foreground">{icon}<span className="text-xs">{label}</span></div><p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p></div>;
}
