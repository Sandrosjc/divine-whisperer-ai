import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getAdminDashboardData } from "@/lib/admin-dashboard.functions";

type SectionKey = "overview" | "visits" | "geography" | "customers" | "affiliates" | "commissions" | "subscriptions" | "finance" | "reports" | "security" | "settings";
const money = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
const date = (value?: string | null) => value ? new Date(value).toLocaleString("pt-BR") : "—";

export function AdminSection({ section }: { section: SectionKey }) {
  const load = useServerFn(getAdminDashboardData);
  const query = useQuery({ queryKey: ["chequetto-admin-dashboard"], queryFn: () => load(), refetchInterval: 5_000, staleTime: 0 });
  if (query.isLoading) return <div className="rounded-xl border bg-card p-8 text-sm text-muted-foreground">Carregando dados protegidos…</div>;
  if (query.isError || !query.data) return <div role="alert" className="rounded-xl border border-destructive/40 bg-card p-6 text-sm">Não foi possível carregar os dados administrativos. Confirme seu acesso de administrador.</div>;
  const d = query.data;
  const paid = d.orders.filter((x: any) => x.status === "paid");
  const revenue = paid.reduce((sum: number, x: any) => sum + Number(x.amount || 0), 0);
  const unique = d.availability.uniqueVisitors ? d.visitStats?.unique ?? 0 : "Indisponível";
  const totalVisits = d.availability.uniqueVisitors ? d.visitStats?.total ?? 0 : "Indisponível";
  const returningVisitors = d.availability.uniqueVisitors ? d.visitStats?.returning ?? 0 : "Indisponível";
  const paths = Object.entries(d.visits.reduce((acc: Record<string, number>, x: any) => { acc[x.path] = (acc[x.path] || 0) + 1; return acc; }, {})).sort((a,b) => Number(b[1])-Number(a[1]));
  const title: Record<SectionKey,string> = {
    overview:"Visão geral", visits:"Visitas e tráfego", geography:"Países e dispositivos", customers:"Clientes", affiliates:"Afiliados",
    commissions:"Comissões", subscriptions:"Assinaturas", finance:"Financeiro", reports:"Relatórios Word", security:"Segurança e auditoria", settings:"Configurações"
  };
  const card = (label: string, value: string | number, detail?: string) => <div key={label} className="rounded-xl border bg-card p-5"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold text-gold">{value}</p>{detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}</div>;
  const table = (headers: string[], rows: (string|number)[][]) => <div className="overflow-x-auto rounded-xl border"><table className="w-full text-left text-sm"><thead className="bg-muted/60 text-muted-foreground"><tr>{headers.map(h=><th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row,i)=><tr key={i} className="border-t">{row.map((v,j)=><td key={j} className="p-3">{v}</td>)}</tr>) : <tr><td className="p-4 text-muted-foreground" colSpan={headers.length}>Nenhum registro disponível.</td></tr>}</tbody></table></div>;
  const exportWord = () => {
    const reportRows = [
      ["Visitas", String(totalVisits)],
      ["Visitantes únicos por navegador", String(unique)],
      ["Visitantes que retornaram", String(returningVisitors)],
      ["Clientes cadastrados", String(d.profiles.length)],
      ["Assinaturas", String(d.subscriptions.length)],
      ["Pedidos", String(d.orders.length)],
      ["Faturamento confirmado", money(revenue)],
    ];
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Relatório Chequetto</title><style>body{font-family:Arial,sans-serif;color:#222}h1{color:#8a6a18}table{border-collapse:collapse;width:100%;margin:16px 0}td,th{border:1px solid #ccc;padding:8px;text-align:left}th{background:#f2eee3}</style></head><body><h1>Chequetto — Relatório administrativo</h1><p>Gerado em ${new Date().toLocaleString("pt-BR")}</p><h2>Resumo</h2><table><tr><th>Indicador</th><th>Resultado</th></tr>${reportRows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join("")}</table><h2>Pedidos e cobranças</h2><table><tr><th>Plano</th><th>Valor</th><th>Status</th><th>Data</th></tr>${d.orders.map((x:any)=>`<tr><td>${x.plan}</td><td>${money(Number(x.amount))}</td><td>${x.status}</td><td>${date(x.created_at)}</td></tr>`).join("")}</table><h2>Páginas acessadas</h2><table><tr><th>Página</th><th>Visitas</th></tr>${paths.map(([p,n])=>`<tr><td>${p}</td><td>${n}</td></tr>`).join("")}</table><p>Nota: informações de país, aparelho, duração e comissões financeiras só serão incluídas após a coleta e o registro correspondentes estarem implementados.</p></body></html>`;
    const blob = new Blob(["\\ufeff", html], { type: "application/msword;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "chequetto-relatorio.doc"; a.click();
    URL.revokeObjectURL(url);
  };
  const exportCsv = (name: string, rows: string[][]) => {
    const csv = rows.map(r => r.map(v => '"' + String(v ?? "").replaceAll('"','""') + '"').join(";")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff"+csv], { type:"text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href=url; a.download=name; a.click(); URL.revokeObjectURL(url);
  };
  return <section className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Chequetto · Administração</p><h1 className="mt-2 text-3xl font-semibold">{title[section]}</h1></div><button onClick={()=>query.refetch()} className="rounded-lg border px-4 py-2 text-sm hover:border-gold">Atualizar dados</button></div>
    {section === "overview" && <>
      {!d.availability.visits && <div role="alert" className="rounded-xl border border-destructive/40 bg-card p-4 text-sm text-destructive">Não foi possível consultar os registros de visitas. Verifique a conexão com o Supabase; os números não serão apresentados como zero.</div>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{card("Visitas registradas",totalVisits)}{card("Visitantes únicos",unique,"Por navegador")}{card("Visitantes que retornaram",returningVisitors,"Nova sessão após 30 minutos")}{card("Clientes cadastrados",d.profiles.length)}{card("Faturamento confirmado",money(revenue),paid.length+" cobranças pagas")}</div>
      <div className="rounded-xl border bg-card p-5"><h2 className="mb-4 font-medium">Páginas mais acessadas (últimos 5.000 registros)</h2>{d.availability.visits ? table(["Página","Visitas"],paths.slice(0,8).map(([p,n])=>[p,n])) : <p className="text-sm text-muted-foreground">Dados de visitas indisponíveis no momento.</p>}</div>
      <p className="text-xs text-muted-foreground">Visitantes únicos são contados uma vez por identificador anônimo de navegador desde a última zeragem. Visitantes que retornaram são navegadores com uma nova sessão após 30 minutos sem atividade. Uma pessoa pode aparecer mais de uma vez se usar navegadores/aparelhos diferentes; várias pessoas no mesmo navegador podem ser contadas como uma. País, dispositivo, duração da sessão e comissões financeiras ainda não são coletados/calculados pelo esquema atual.</p>
    </>}
    {section === "visits" && <>{!d.availability.visits ? <div role="alert" className="rounded-xl border border-destructive/40 bg-card p-5 text-sm text-destructive">Não foi possível consultar os registros de visitas no Supabase. Os dados estão indisponíveis, não zerados.</div> : <><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{card("Visitas totais",totalVisits)}{card("Visitantes únicos",unique,"Por navegador")}{card("Visitantes que retornaram",returningVisitors,"Nova sessão após 30 minutos")}{card("Páginas distintas",paths.length)}</div>{table(["Página","Visitas"],paths.map(([p,n])=>[p,n]))}</>}</>}
    {section === "geography" && <div className="rounded-xl border bg-card p-6"><h2 className="font-medium">Dados geográficos e aparelhos</h2><p className="mt-2 text-sm text-muted-foreground">O registro de visitas atual guarda caminho, identificador anônimo e data. Não armazena país, navegador, aparelho ou duração. Esses campos aparecem como indisponíveis, sem estimativas inventadas.</p></div>}
    {section === "customers" && <>{card("Clientes cadastrados",d.profiles.length)}{table(["Nome","E-mail","Plano","Cadastro"],d.profiles.map((x:any)=>[x.full_name || "—",x.email || "—",x.plan || "—",date(x.created_at)]))}</>}
    {section === "affiliates" && <>{card("Eventos de indicação",d.referrals.length)}{table(["Afiliado","Cliente indicado","Status","Data"],d.referrals.map((x:any)=>[x.referrer_id,x.referred_id,x.status,date(x.created_at)]))}<p className="text-xs text-muted-foreground">A tabela atual registra eventos de indicação e créditos, não cadastro financeiro completo de afiliados.</p></>}
    {section === "commissions" && <div className="rounded-xl border bg-card p-6"><h2 className="font-medium">Comissões financeiras</h2><p className="mt-2 text-sm text-muted-foreground">Regra aprovada: 30% do primeiro pagamento confirmado e 10% das renovações confirmadas. O banco atual ainda não possui razão financeira de comissões nem vínculo completo de pagamentos recorrentes; por segurança, nenhum valor de comissão será inventado ou marcado como devido.</p></div>}
    {section === "subscriptions" && <>{card("Assinaturas registradas",d.subscriptions.length)}{table(["ID Asaas","Cliente","Plano","Status","Criada em"],d.subscriptions.map((x:any)=>[x.asaas_subscription_id,x.user_id,x.plan,x.status,date(x.created_at)]))}</>}
    {section === "finance" && <>{<div className="grid gap-3 sm:grid-cols-3">{card("Total confirmado",money(revenue))}{card("Pagamentos confirmados",paid.length)}{card("Pedidos registrados",d.orders.length)}</div>}{table(["Plano","Valor","Status","Criado em","Pago em"],d.orders.map((x:any)=>[x.plan,money(Number(x.amount)),x.status,date(x.created_at),date(x.paid_at)]))}</>}
    {section === "reports" && <div className="space-y-4 rounded-xl border bg-card p-6"><h2 className="font-medium">Exportar dados para relatórios</h2><p className="text-sm text-muted-foreground">Gere um relatório compatível com Microsoft Word (.doc), com resumo, faturamento, pedidos e páginas acessadas. Os dados ausentes no banco são identificados como indisponíveis, nunca estimados.</p><div className="flex flex-wrap gap-2"><button className="rounded-lg border px-4 py-2 text-sm hover:border-gold" onClick={exportWord}>Baixar relatório Word (.doc)</button><button className="rounded-lg border px-4 py-2 text-sm hover:border-gold" onClick={()=>exportCsv("chequetto-visitas.csv",[["pagina","visitas"],...paths.map(([p,n])=>[String(p),String(n)])])}>Baixar visitas (CSV)</button><button className="rounded-lg border px-4 py-2 text-sm hover:border-gold" onClick={()=>exportCsv("chequetto-financeiro.csv",[["plano","valor","status","criado_em","pago_em"],...d.orders.map((x:any)=>[x.plan,String(x.amount),x.status,x.created_at,x.paid_at||""])])}>Baixar financeiro (CSV)</button></div></div>}
    {section === "security" && <div className="rounded-xl border bg-card p-6"><h2 className="font-medium">Proteção administrativa</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground"><li>Consultas protegidas no servidor por sessão administrativa assinada e armazenada em cookie HttpOnly.</li><li>A senha é validada no servidor com o segredo privado ADMIN_PASSWORD do Render.</li><li>Chaves de serviço não são enviadas ao navegador.</li><li>Sem trilha de auditoria administrativa completa ainda.</li></ul></div>}
    {section === "settings" && <div className="rounded-xl border bg-card p-6"><h2 className="font-medium">Configurações do painel</h2><p className="mt-2 text-sm text-muted-foreground">Área reservada para preferências administrativas e parâmetros de relatórios. Nenhuma configuração de cobrança ou plano é alterada por esta tela.</p></div>}
  </section>;
}
