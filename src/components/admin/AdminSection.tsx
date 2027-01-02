import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getAdminDashboardData } from "@/lib/admin-dashboard.functions";

type SectionKey = "overview" | "visits" | "geography" | "customers" | "affiliates" | "commissions" | "subscriptions" | "finance" | "reports" | "security" | "settings";
const money = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
const countBy = (rows: any[], key: string) => Object.entries(rows.reduce((acc: Record<string, number>, row: any) => {
  const value = String(row[key] || "").trim();
  if (value) acc[value] = (acc[value] || 0) + 1;
  return acc;
}, {})).sort((a, b) => Number(b[1]) - Number(a[1]));
const countryLabel = (code: string) => {
  try { return new Intl.DisplayNames(["pt-BR"], { type: "region" }).of(code) || code; }
  catch { return code; }
};
const stateNames: Record<string, string> = {
  AC:"Acre", AL:"Alagoas", AP:"Amapá", AM:"Amazonas", BA:"Bahia", CE:"Ceará", DF:"Distrito Federal",
  ES:"Espírito Santo", GO:"Goiás", MA:"Maranhão", MT:"Mato Grosso", MS:"Mato Grosso do Sul",
  MG:"Minas Gerais", PA:"Pará", PB:"Paraíba", PR:"Paraná", PE:"Pernambuco", PI:"Piauí",
  RJ:"Rio de Janeiro", RN:"Rio Grande do Norte", RS:"Rio Grande do Sul", RO:"Rondônia",
  RR:"Roraima", SC:"Santa Catarina", SP:"São Paulo", SE:"Sergipe", TO:"Tocantins"
};
const regionLabel = (value: string) => {
  const code = value.startsWith("BR-") ? value.slice(3) : value;
  return stateNames[code] || value;
};
const date = (value?: string | null) => value ? new Date(value).toLocaleString("pt-BR") : "—";

export function AdminSection({ section }: { section: SectionKey }) {
  const [period, setPeriod] = useState("all");
  const load = useServerFn(getAdminDashboardData);
  const query = useQuery({ queryKey: ["chequetto-admin-dashboard"], queryFn: () => load(), refetchInterval: 5_000, staleTime: 0 });
  if (query.isLoading) return <div className="rounded-xl border bg-card p-8 text-sm text-muted-foreground">Carregando dados protegidos…</div>;
  if (query.isError || !query.data) return <div role="alert" className="rounded-xl border border-destructive/40 bg-card p-6 text-sm">Não foi possível carregar os dados administrativos. Confirme seu acesso de administrador.</div>;
  const d = query.data;
  const paid = d.availability.orders
    ? d.orders.filter((x: any) => x.status === "paid")
    : d.profiles.filter((x: any) => !["free", "trial"].includes(String(x.plan || "free").toLowerCase()));
  const revenue = d.availability.orders
    ? paid.reduce((sum: number, x: any) => sum + Number(x.amount || 0), 0)
    : null;
  const unique = d.availability.uniqueVisitors ? d.visitStats?.unique ?? 0 : "Indisponível";
  const totalVisits = d.availability.uniqueVisitors ? d.visitStats?.total ?? 0 : "Indisponível";
  const firstTimeToday = d.availability.uniqueVisitors ? d.visitStats?.firstTimeToday ?? 0 : "Indisponível";
  const periodStart = (() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (period === "today") return start;
    if (period === "yesterday") { start.setDate(start.getDate() - 1); return start; }
    if (period === "7d") { start.setDate(start.getDate() - 6); return start; }
    if (period === "lastWeek") {
      const day = (start.getDay() + 6) % 7;
      start.setDate(start.getDate() - day - 7);
      return start;
    }
    if (period === "30d") { start.setDate(start.getDate() - 29); return start; }
    if (period === "lastMonth") return new Date(now.getFullYear(), now.getMonth() - 1, 1);
    if (period === "3m") return new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    if (period === "6m") return new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
    if (period === "12m") return new Date(now.getFullYear(), now.getMonth() - 12, now.getDate());
    return null;
  })();
  const periodEnd = period === "yesterday"
    ? new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())
    : period === "lastWeek"
      ? new Date((() => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - ((d.getDay()+6)%7)); return d; })())
      : period === "lastMonth"
        ? new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        : null;
  const filteredVisits = d.visits.filter((x: any) => {
    if (period === "all") return true;
    const created = new Date(x.created_at);
    return (!periodStart || created >= periodStart) && (!periodEnd || created < periodEnd);
  });
  const filteredUnique = new Set(filteredVisits.map((x: any) => x.visitor_hash).filter(Boolean)).size;
  const geoVisits = d.visits.filter((x: any) => x.country_code || x.region_code || x.city || x.device_type || x.browser || x.operating_system || x.referrer_source);
  const countries = countBy(geoVisits, "country_code").map(([code, n]) => [countryLabel(code), n] as [string, number]);
  const states = countBy(geoVisits.filter((x: any) => x.region_code), "region_code").map(([code, n]) => [regionLabel(code), n] as [string, number]);
  const cities = countBy(geoVisits.filter((x: any) => x.city), "city");
  const devices = countBy(geoVisits, "device_type");
  const browsers = countBy(geoVisits, "browser");
  const systems = countBy(geoVisits, "operating_system");
  const sources = countBy(geoVisits, "referrer_source");
  const filteredPaths = Object.entries(filteredVisits.reduce((acc: Record<string, number>, x: any) => { acc[x.path] = (acc[x.path] || 0) + 1; return acc; }, {})).sort((a,b) => Number(b[1])-Number(a[1]));
  const paths = filteredPaths;
  const periodLabel: Record<string,string> = { all:"Todo o período", today:"Hoje", yesterday:"Ontem", "7d":"Últimos 7 dias", lastWeek:"Semana passada", "30d":"Últimos 30 dias", lastMonth:"Mês passado", "3m":"Últimos 3 meses", "6m":"Últimos 6 meses", "12m":"Últimos 12 meses" };
  const periodOptions = [["all","Todo o período"],["today","Hoje"],["yesterday","Ontem"],["7d","Últimos 7 dias"],["lastWeek","Semana passada"],["30d","Últimos 30 dias"],["lastMonth","Mês passado"],["3m","Últimos 3 meses"],["6m","Últimos 6 meses"],["12m","Últimos 12 meses"]] as const;
  const periodFilter = <div className="rounded-xl border bg-card p-4 space-y-3">
    <p className="text-sm font-medium">Filtrar por período</p>
    <div className="flex flex-wrap gap-2">{periodOptions.map(([value,label])=><button key={value} type="button" aria-pressed={period===value} onClick={()=>setPeriod(value)} className={"rounded-lg border px-3 py-2 text-sm transition "+(period===value?"border-gold bg-gold/10 text-gold font-semibold":"hover:border-gold")}>{label}</button>)}</div>
    <p className="text-xs text-muted-foreground">Filtro visual; não altera registros nem cálculos do banco.</p>
  </div>;
  const title: Record<SectionKey,string> = {
    overview:"Visão geral", visits:"Visitas e tráfego", geography:"Países e dispositivos", customers:"Clientes", affiliates:"Afiliados",
    commissions:"Comissões", subscriptions:"Assinaturas", finance:"Financeiro", reports:"Relatórios Word", security:"Segurança e auditoria", settings:"Configurações"
  };
  const card = (label: string, value: string | number, detail?: string) => <div key={label} className="rounded-xl border bg-card p-5"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold text-gold">{value}</p>{detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}</div>;
  const table = (headers: string[], rows: (string|number)[][]) => <div className="overflow-x-auto rounded-xl border"><table className="w-full text-left text-sm"><thead className="bg-muted/60 text-muted-foreground"><tr>{headers.map(h=><th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row,i)=><tr key={i} className="border-t">{row.map((v,j)=><td key={j} className="p-3">{v}</td>)}</tr>) : <tr><td className="p-4 text-muted-foreground" colSpan={headers.length}>Nenhum registro disponível.</td></tr>}</tbody></table></div>;
  const exportWord = () => {
    const reportRows = [
      ["Visitas", String(totalVisits)],
      ["Visitantes únicos por IP", String(unique)],
      ["Clientes cadastrados", String(d.profiles.length)],
      ["Assinaturas", String(d.subscriptions.length)],
      ["Pedidos", String(d.orders.length)],
      ["Faturamento confirmado", revenue === null ? "Indisponível" : money(revenue)],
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
    {(section === "overview" || section === "visits") && periodFilter}
    {section === "overview" && <>
      {!d.availability.visits && <div role="alert" className="rounded-xl border border-destructive/40 bg-card p-4 text-sm text-destructive">Não foi possível consultar os registros de visitas. Verifique a conexão com o Supabase; os números não serão apresentados como zero.</div>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{card("Total geral de visitas",totalVisits,"Total informado pelo banco")}{card("Visitas no período",filteredVisits.length,periodLabel[period])}{card("Visitantes únicos no período",filteredUnique,"1 vez por visitante")}{card("Primeira vez (hoje)",firstTimeToday,"Novos IPs hoje")}{card("Pagantes",paid.length,revenue === null ? "Valor confirmado: indisponível" : money(revenue)+" confirmados")}</div>
      <div className="rounded-xl border bg-card p-5"><h2 className="mb-4 font-medium">Páginas mais acessadas · {periodLabel[period]}</h2>{d.availability.visits ? table(["Página","Visitas"],paths.slice(0,8).map(([p,n])=>[p,n])) : <p className="text-sm text-muted-foreground">Dados de visitas indisponíveis no momento.</p>}</div>
      <p className="text-xs text-muted-foreground">Medição reiniciada em 24/12/2026. Cada IP é registrado apenas uma vez; cliques repetidos e trocas de página do mesmo IP não somam novamente. O banco armazena somente o hash do IP, nunca o IP puro. País, dispositivo, duração da sessão e comissões financeiras ainda não são coletados/calculados pelo esquema atual.</p>
    </>}
    {section === "visits" && <>{!d.availability.visits ? <div role="alert" className="rounded-xl border border-destructive/40 bg-card p-5 text-sm text-destructive">Não foi possível consultar os registros de visitas no Supabase. Os dados estão indisponíveis, não zerados.</div> : <><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{card("Visitas no período",filteredVisits.length,periodLabel[period])}{card("Visitantes únicos no período",filteredUnique,"Identificadores anônimos distintos")}{card("Primeira vez (hoje)",firstTimeToday,"Novos visitantes hoje")}{card("Páginas distintas",paths.length)}</div><div className="space-y-3"><h2 className="font-medium">Pessoas que acessaram · {periodLabel[period]}</h2><p className="text-xs text-muted-foreground">Cada linha representa um registro de visitante. Por privacidade, o sistema mostra apenas um identificador anônimo (hash), a data e a página; não guarda o IP puro nem identifica a pessoa pelo nome.</p>{table(["Visitante (ID anônimo)","Data e hora","Página"],filteredVisits.map((x:any)=>[String(x.visitor_hash || "—").slice(0,16),date(x.created_at),x.path || "—"]))}</div><div className="space-y-3"><h2 className="font-medium">Páginas acessadas · {periodLabel[period]}</h2>{table(["Página","Visitas"],paths.map(([p,n])=>[p,n]))}</div></>}</>}
    {section === "geography" && <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {card("Visitantes com dados", geoVisits.length, "Registros coletados após a atualização")}
        {card("Países", countries.length, "Localização aproximada")}
        {card("Estados / regiões", states.length, "Quando informados pela rede")}
        {card("Celulares", devices.find(([name]) => name === "celular")?.[1] ?? 0, "Tipo de aparelho")}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border bg-card p-5"><h2 className="font-medium">🌎 Países</h2>{table(["País","Visitantes"], countries)}</div>
        <div className="space-y-3 rounded-xl border bg-card p-5"><h2 className="font-medium">📍 Estados e regiões</h2>{table(["Estado / região","Visitantes"], states)}</div>
        <div className="space-y-3 rounded-xl border bg-card p-5"><h2 className="font-medium">📱 Tipo de aparelho</h2>{table(["Aparelho","Visitantes"], devices)}</div>
        <div className="space-y-3 rounded-xl border bg-card p-5"><h2 className="font-medium">💻 Sistemas operacionais</h2>{table(["Sistema","Visitantes"], systems)}</div>
        <div className="space-y-3 rounded-xl border bg-card p-5"><h2 className="font-medium">🌐 Navegadores</h2>{table(["Navegador","Visitantes"], browsers)}</div>
        <div className="space-y-3 rounded-xl border bg-card p-5"><h2 className="font-medium">🔎 Origem do acesso</h2>{table(["Origem","Visitantes"], sources)}</div>
        <div className="space-y-3 rounded-xl border bg-card p-5 lg:col-span-2"><h2 className="font-medium">Cidades identificadas</h2>{table(["Cidade","Visitantes"], cities)}</div>
      </div>
      <p className="text-xs text-muted-foreground">A localização é aproximada e depende dos dados fornecidos pela rede e pela Vercel. Tipo de aparelho, navegador e sistema são identificados pelo navegador; não identificam a pessoa. Os registros anteriores à atualização não possuem esses dados e não serão preenchidos retroativamente.</p>
      {geoVisits.length === 0 && <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">A coleta está preparada. Os dados aparecerão conforme novas pessoas acessarem o site após a publicação.</p>}
    </>}
    {section === "customers" && <>{card("Clientes cadastrados",d.profiles.length)}{table(["Nome","E-mail","Plano","Cadastro"],d.profiles.map((x:any)=>[x.full_name || "—",x.email || "—",x.plan || "—",date(x.created_at)]))}</>}
    {section === "affiliates" && <>{card("Eventos de indicação",d.referrals.length)}{table(["Afiliado","Cliente indicado","Status","Data"],d.referrals.map((x:any)=>[x.referrer_id,x.referred_id,x.status,date(x.created_at)]))}<p className="text-xs text-muted-foreground">A tabela atual registra eventos de indicação e créditos, não cadastro financeiro completo de afiliados.</p></>}
    {section === "commissions" && <div className="rounded-xl border bg-card p-6"><h2 className="font-medium">Comissões financeiras</h2><p className="mt-2 text-sm text-muted-foreground">Regra aprovada: 30% do primeiro pagamento confirmado e 10% das renovações confirmadas. O banco atual ainda não possui razão financeira de comissões nem vínculo completo de pagamentos recorrentes; por segurança, nenhum valor de comissão será inventado ou marcado como devido.</p></div>}
    {section === "subscriptions" && <>{card("Assinaturas registradas",d.subscriptions.length)}{table(["ID Asaas","Cliente","Plano","Status","Criada em"],d.subscriptions.map((x:any)=>[x.asaas_subscription_id,x.user_id,x.plan,x.status,date(x.created_at)]))}</>}
    {section === "finance" && <>{<div className="grid gap-3 sm:grid-cols-3">{card("Total confirmado",revenue === null ? "Indisponível" : money(revenue))}{card("Pagamentos confirmados",paid.length)}{card("Pedidos registrados",d.orders.length)}</div>}{table(["Plano","Valor","Status","Criado em","Pago em"],d.orders.map((x:any)=>[x.plan,money(Number(x.amount)),x.status,date(x.created_at),date(x.paid_at)]))}</>}
    {section === "reports" && <div className="space-y-4 rounded-xl border bg-card p-6"><h2 className="font-medium">Exportar dados para relatórios</h2><p className="text-sm text-muted-foreground">Gere um relatório compatível com Microsoft Word (.doc), com resumo, faturamento, pedidos e páginas acessadas. Os dados ausentes no banco são identificados como indisponíveis, nunca estimados.</p><div className="flex flex-wrap gap-2"><button className="rounded-lg border px-4 py-2 text-sm hover:border-gold" onClick={exportWord}>Baixar relatório Word (.doc)</button><button className="rounded-lg border px-4 py-2 text-sm hover:border-gold" onClick={()=>exportCsv("chequetto-visitas.csv",[["pagina","visitas"],...paths.map(([p,n])=>[String(p),String(n)])])}>Baixar visitas (CSV)</button><button className="rounded-lg border px-4 py-2 text-sm hover:border-gold" onClick={()=>exportCsv("chequetto-financeiro.csv",[["plano","valor","status","criado_em","pago_em"],...d.orders.map((x:any)=>[x.plan,String(x.amount),x.status,x.created_at,x.paid_at||""])])}>Baixar financeiro (CSV)</button></div></div>}
    {section === "security" && <div className="rounded-xl border bg-card p-6"><h2 className="font-medium">Proteção administrativa</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground"><li>Consultas protegidas no servidor por sessão administrativa assinada e armazenada em cookie HttpOnly.</li><li>A senha é validada no servidor com o segredo privado ADMIN_PASSWORD do Render.</li><li>Chaves de serviço não são enviadas ao navegador.</li><li>Sem trilha de auditoria administrativa completa ainda.</li></ul></div>}
    {section === "settings" && <div className="rounded-xl border bg-card p-6"><h2 className="font-medium">Configurações do painel</h2><p className="mt-2 text-sm text-muted-foreground">Área reservada para preferências administrativas e parâmetros de relatórios. Nenhuma configuração de cobrança ou plano é alterada por esta tela.</p></div>}
  </section>;
}
