import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useLocation,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { History, Image as ImageIcon, Menu, MessageSquarePlus, PanelRight, Search, UserRound, Volume2, VolumeX } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { I18nProvider } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { WhatsAppFloatingButton } from "@/components/WhatsAppFloatingButton";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Chequetto AI — Inteligência Artificial Brasileira" },
      { name: "description", content: "Converse com a Chequetto, inteligência artificial brasileira para aprender, criar, organizar e resolver tarefas do dia a dia." },
      { property: "og:title", content: "Chequetto AI — Inteligência Artificial Brasileira" },
      { property: "og:description", content: "Uma assistente inteligente, acolhedora e prática para pessoas, estudantes, profissionais e empresas." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
      { name: "twitter:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
      { rel: "alternate icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "shortcut icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try { const theme = localStorage.getItem("chq-theme"); document.documentElement.classList.toggle("dark", theme === "dark"); } catch {}` }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}


const MASTER_PLANS = [
  { label: "Grátis", to: "/planos/gratis" },
  { label: "Social", to: "/planos/social" },
  { label: "Estudante", to: "/planos/estudante" },
  { label: "Família", to: "/planos/familia" },
  { label: "Casa Inteligente", to: "/planos/casa-inteligente" },
  { label: "Profissões", to: "/planos/profissoes" },
  { label: "Medicina Pro", to: "/medicina" },
  { label: "Empresa", to: "/planos/empresa" },
  { label: "Horta em Casa", to: "/?news_topic=Quero%20ajuda%20com%20minha%20Horta%20em%20Casa" },
  { label: "Receitas", to: "/receitas" },
  { label: "Culinário", to: "/planos/culinario" },
];

function ChequettoMasterShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (alive) setSignedIn(Boolean(data.session && !data.session.user.is_anonymous));
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session && !session.user.is_anonymous));
    });
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, []);

  const isActive = (to: string) => to === "/" ? location.pathname === "/" : location.pathname === to || location.pathname.startsWith(to + "/");
  const isUtilityRoute = location.pathname.startsWith("/admin") || location.pathname.startsWith("/api/");
  const isOwnLayoutRoute = location.pathname.startsWith("/medicina") || location.pathname === "/receitas";
  if (isUtilityRoute || isOwnLayoutRoute) return <>{children}</>;

  const sidebarLinks = [
    { label: "Nova conversa", to: "/", icon: MessageSquarePlus },
    { label: "Histórico", to: "/dashboard", icon: History },
    { label: "Pesquisa", to: "/chat?mode=search", icon: Search },
    { label: "Imagem", to: "/videos", icon: ImageIcon },
  ];

  return (
    <div className="chq-master">
      <header className="chq-master-header">
        <Link to="/" className="chq-master-brand" aria-label="Chequetto AI — Início">
          <span className="chq-master-brand-art" role="img" aria-label="Símbolo oficial Chequetto" />
          <span>CHEQUETTO <b>AI</b></span>
        </Link>
        <div className="chq-master-header-actions">
          <button className={`chq-master-icon-button ${audioEnabled ? "is-active" : ""}`} type="button" aria-label={audioEnabled ? "Desativar áudio" : "Ativar áudio"} aria-pressed={audioEnabled} onClick={() => setAudioEnabled(v => !v)}>
            {audioEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <Link className="chq-master-auth-link" to="/auth">Entrar</Link>
          <Link className="chq-master-auth-link is-primary" to="/auth" search={{ mode: "up" } as never}>Criar conta</Link>
          <Link className="chq-master-profile" to={signedIn ? "/settings" : "/auth"} aria-label="Perfil do usuário"><UserRound size={18} /></Link>
        </div>
      </header>

      <div className="chq-master-mobilebar">
        <button type="button" onClick={() => setLeftOpen(true)} aria-label="Abrir funcionalidades"><Menu size={20} /></button>
        <span>CHEQUETTO AI</span>
        <button type="button" onClick={() => setRightOpen(true)} aria-label="Abrir planos"><PanelRight size={20} /></button>
      </div>

      <div className="chq-master-grid">
        {leftOpen && <button className="chq-master-scrim" aria-label="Fechar menu" onClick={() => setLeftOpen(false)} />}
        <aside className={`chq-master-left ${leftOpen ? "is-open" : ""}`}>
          <div className="chq-master-section-label">FUNCIONALIDADES</div>
          <nav aria-label="Funcionalidades">
            {sidebarLinks.map(item => {
              const Icon = item.icon;
              return <Link key={item.label} to={item.to as never} onClick={() => setLeftOpen(false)} className={`chq-master-nav-item ${isActive(item.to) ? "is-active" : ""}`}>
                <Icon size={17} strokeWidth={1.8} /><span>{item.label}</span>
              </Link>;
            })}
          </nav>
          <div className="chq-master-left-foot">Sua inteligência artificial, em um só lugar.</div>
        </aside>

        <main className="chq-master-workspace" id="main-content">{children}</main>

        {rightOpen && <button className="chq-master-scrim chq-master-scrim-right" aria-label="Fechar planos" onClick={() => setRightOpen(false)} />}
        <aside className={`chq-master-right ${rightOpen ? "is-open" : ""}`}>
          <div className="chq-master-section-label">PLANOS</div>
          <nav aria-label="Planos Chequetto">
            {MASTER_PLANS.map(plan => <Link key={plan.label} to={plan.to as never} onClick={() => setRightOpen(false)} className={`chq-master-plan ${isActive(plan.to) ? "is-active" : ""}`}>
              <span className="chq-master-plan-dot" /><span>{plan.label}</span>
            </Link>)}
          </nav>
        </aside>
      </div>
    </div>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const location = useLocation();
  useEffect(() => {
    const path = location.pathname;
    if (path.startsWith("/admin") || path.startsWith("/api/")) return;
    void fetch("/api/public/visits?path=" + encodeURIComponent(path), { method: "POST", credentials: "same-origin", keepalive: true }).catch(() => {});
  }, [location.pathname]);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <I18nProvider>
        <ChequettoMasterShell><Outlet /></ChequettoMasterShell>
        {!location.pathname.startsWith("/medicina") && location.pathname !== "/receitas" && <WhatsAppFloatingButton />}
        <Toaster />
      </I18nProvider>
    </QueryClientProvider>
  );
}
