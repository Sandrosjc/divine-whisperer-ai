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
import type { Session } from "@supabase/supabase-js";
import { History, Image as ImageIcon, Menu, MessageSquarePlus, Settings, UserRound, Volume2, VolumeX } from "lucide-react";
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


function ChequettoMasterShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [leftOpen, setLeftOpen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");

  useEffect(() => {
    let alive = true;
    const applySession = (session: Session | null) => {
      const user = session?.user;
      if (!alive) return;
      setSignedIn(Boolean(user && !user.is_anonymous));
      setAvatarUrl(typeof user?.user_metadata?.avatar_url === "string" ? user.user_metadata.avatar_url : "");
    };
    void supabase.auth.getSession().then(({ data }) => applySession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => applySession(session));
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, []);

  const isActive = (to: string) => to === "/" ? location.pathname === "/" : location.pathname === to || location.pathname.startsWith(to + "/");
  const isUtilityRoute = location.pathname.startsWith("/admin") || location.pathname.startsWith("/api/");
  const isOwnLayoutRoute = location.pathname.startsWith("/medicina") || location.pathname === "/receitas";
  if (isUtilityRoute || isOwnLayoutRoute) return <>{children}</>;

  const sidebarLinks = [
    { label: "Nova conversa", to: "/", icon: MessageSquarePlus },
    { label: "Histórico", to: "/dashboard", icon: History },
    { label: "Imagem", to: "/imagens", icon: ImageIcon },
    { label: "Configurações", to: "/settings", icon: Settings },
  ];

  return (
    <div className="chq-master">
      <header className="chq-master-header">
        <Link to="/" className="chq-master-brand" aria-label="Chequetto AI — Início">
          <span className="chq-master-brand-art" role="img" aria-label="Símbolo oficial Chequetto" />
          <span>IA <b>CHEQUETTO</b></span>
        </Link>
        <div className="chq-master-header-actions">
          <button className={`chq-master-icon-button ${audioEnabled ? "is-active" : ""}`} type="button" aria-label={audioEnabled ? "Desativar áudio" : "Ativar áudio"} aria-pressed={audioEnabled} onClick={() => setAudioEnabled(v => !v)}>
            {audioEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <Link className="chq-master-auth-link" to="/auth">Entrar</Link>
          <Link className="chq-master-auth-link is-primary" to="/auth" search={{ mode: "up" } as never}>Criar conta</Link>
          {signedIn && <Link className="chq-master-profile" to="/settings" aria-label="Perfil do usuário">{avatarUrl ? <img src={avatarUrl} alt="Perfil" className="h-full w-full rounded-full object-cover" /> : <UserRound size={18} />}</Link>}
        </div>
      </header>

      <div className="chq-master-mobilebar">
        <button type="button" onClick={() => setLeftOpen(true)} aria-label="Abrir funcionalidades"><Menu size={20} /></button>
        <span>IA CHEQUETTO</span>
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
          <div className="chq-master-section-label chq-master-institutional-title" style={{ marginTop: "24px" }}>INSTITUCIONAL</div>
          <nav aria-label="Links institucionais" className="chq-master-institutional-nav">
            {[
              ["Sobre", "/sobre"],
              ["Como funciona", "/faq"],
              ["Planos", "/plans"],
              ["Perguntas frequentes", "/faq"],
              ["Termos", "/termos"],
              ["Contato", "/contato"],
              ["Mapa do site", "/mapa-do-site"],
            ].map(([label, href]) => (
              <a key={label} href={href} onClick={() => setLeftOpen(false)}>{label}</a>
            ))}
          </nav>
          <a
            className="chq-master-affiliate-link"
            href="https://wa.me/5528999038527?text=Ol%C3%A1%21%20Quero%20participar%20do%20programa%20de%20afiliados%20Chequetto."
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setLeftOpen(false)}
          >
            <span className="chq-master-affiliate-title">SEJA UM AFILIADO</span>
            <span className="chq-master-affiliate-caption">Indique a Chequetto e fale com nossa equipe</span>
          </a>
          <div className="chq-master-left-foot" style={{ marginTop: "26px", padding: "13px 12px", border: "1px solid #b9d9d8", borderRadius: "11px", background: "linear-gradient(135deg, #f0f8f8 0%, #e5f2f1 100%)", boxShadow: "0 3px 12px rgba(20, 78, 82, 0.08)" }}>
            <div style={{ color: "#155e63", fontSize: "13px", fontWeight: 900, letterSpacing: "0.13em", lineHeight: 1.25 }}>CHEQUETTO AI</div>
            <div className="mt-2 flex items-center gap-2" style={{ color: "#16805c", fontSize: "11px", fontWeight: 800, letterSpacing: "0.04em" }}>
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-90"></span>
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
              </span>
              <span>SISTEMA ONLINE</span>
            </div>
          </div>
        </aside>

        <main className="chq-master-workspace" id="main-content">{children}</main>
        <aside className="chq-master-right chq-attendant-panel" aria-label="Atendente Chequetto">
          <div className="chq-attendant-content">
            <div className="chq-attendant-art">
              <img src="/images/CHEQUETTO%20ATENDENTE.jpeg" alt="Chequetto IA — soluções para negócios e atendimento pelo WhatsApp" />
              <a className="chq-attendant-whatsapp-hotspot" href="https://wa.me/5528999038527?text=Ol%C3%A1%21%20Gostaria%20de%20conhecer%20melhor%20a%20Chequetto%20AI." target="_blank" rel="noopener noreferrer" aria-label="Falar com a equipe Chequetto pelo WhatsApp" />
            </div>
            <section className="chq-sales-chat" aria-label="Chat comercial Chequetto">
              <div className="chq-sales-chat-composer">
                <span>Me conte sua ideia.</span>
                <span className="chq-sales-chat-send" aria-hidden="true">↑</span>
              </div>
            </section>
          </div>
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
