import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { LayoutDashboard, ChartNoAxesCombined, Globe2, Users, Handshake, Wallet, CreditCard, FileText, ShieldCheck, Settings, LogOut, Menu, X, Database } from "lucide-react";

export const Route = createFileRoute("/admin")({ head:()=>({meta:[{title:"Administração | Chequetto"},{name:"robots",content:"noindex,nofollow"}]}), component:AdminLayout });
const links = [
  ["/admin","Visão geral",LayoutDashboard],
  ["/admin/visits","Visitas e tráfego",ChartNoAxesCombined],["/admin/geography","Países e dispositivos",Globe2],
  ["/admin/customers","Clientes",Users],["/admin/affiliates","Afiliados",Handshake],
  ["/admin/commissions","Comissões",Wallet],["/admin/subscriptions","Assinaturas",CreditCard],
  ["/admin/finance","Financeiro",ChartNoAxesCombined],["/admin/reports","Relatórios Word",FileText],
  ["/admin/security","Segurança",ShieldCheck],["/admin/settings","Configurações",Settings],["/admin/microdados","Microdados ENEM",Database],
] as const;
function AdminLayout(){
 const navigate=useNavigate();
 const [access,setAccess]=useState<"checking"|"allowed"|"denied">("checking"), [open,setOpen]=useState(false);
 useEffect(()=>{
  let active=true;
  const controller=new AbortController();
  const timeout=window.setTimeout(()=>controller.abort(),8000);
  fetch("/api/admin/session",{credentials:"same-origin",cache:"no-store",signal:controller.signal})
   .then(r=>{if(active)setAccess(r.ok?"allowed":"denied");})
   .catch(()=>{if(active)setAccess("denied");})
   .finally(()=>window.clearTimeout(timeout));
  return()=>{active=false;window.clearTimeout(timeout);controller.abort();};
 },[]);
 async function leave(){await fetch("/api/admin/session",{method:"DELETE",credentials:"same-origin"});navigate({to:"/admin-access",replace:true});}
 if(access==="checking") return <main className="grid min-h-screen place-items-center bg-background text-muted-foreground">Verificando senha administrativa…</main>;
 if(access==="denied") return <main className="grid min-h-screen place-items-center bg-background p-6"><div className="max-w-sm rounded-2xl border bg-card p-8 text-center"><h1 className="text-2xl font-semibold">Acesso restrito</h1><p className="mt-2 text-sm text-muted-foreground">Informe a senha administrativa configurada no Render.</p><Link to="/admin-access" className="mt-5 inline-flex rounded-lg bg-primary px-4 py-2 text-primary-foreground">Entrar como administrador</Link></div></main>;
 return <div className="min-h-screen bg-background text-foreground lg:flex">
  <button aria-label="Abrir menu" onClick={()=>setOpen(!open)} className="fixed right-4 top-4 z-50 rounded-lg border bg-card p-2 lg:hidden">{open?<X/>:<Menu/>}</button>
  <aside className={(open?"translate-x-0":"-translate-x-full")+" fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r bg-card p-5 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0"}>
   <div className="mb-8 flex items-center gap-3"><Logo size={38}/><div><p className="font-semibold">Chequetto</p><p className="text-[10px] uppercase tracking-[0.22em] text-gold">Administração</p></div></div>
   <nav className="flex-1 space-y-1 overflow-y-auto">{links.map(([to,label,Icon])=><Link key={to} to={to} onClick={()=>setOpen(false)} activeOptions={{exact:to==="/admin"}} activeProps={{className:"border-gold bg-gold/10 text-gold"}} className="flex items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"><Icon size={17}/>{label}</Link>)}</nav>
   <div className="border-t pt-4"><button onClick={leave} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted"><LogOut size={17}/>Sair com segurança</button></div>
  </aside>
  <main className="min-w-0 flex-1 p-4 pt-16 sm:p-7 lg:p-10"><div className="mx-auto max-w-7xl"><Outlet/></div></main>
 </div>;
}
