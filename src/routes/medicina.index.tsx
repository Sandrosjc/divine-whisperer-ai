import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import {
  Activity, ArrowLeftRight, BookOpen, Calculator, CheckCircle, ChevronDown, ChevronRight,
  ClipboardList, FileText, GraduationCap, History, Home, LayoutDashboard, Library, Menu,
  MessageSquare, Mic, Microscope, Paperclip, Pill, Plus, Search, SendHorizontal, Settings,
  ShieldCheck, Stethoscope, UserRound, X
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMedicineProfileControls, type MedicineProfile } from "@/lib/medicina-context";

export const Route = createFileRoute("/medicina/")({ component: MedicineDashboard });

const logoUrl = "https://f001.backblazeb2.com/file/omnicoder-public/production/projects/33429_994fe42f6c1df9507f092afec0fd41d641c1bee7b6cdbbf32f809540b9a6acad/259469/1796762514633.png";

const navGroups = [
  { id: "principal", title: "Menu Principal", icon: Home, items: ["Início", "Medicina IA"] },
  { id: "producao", title: "Produção Médica", icon: FileText, items: ["SOAP Pro", "Passagem de Plantão", "Criar artigos", "Redes sociais"] },
  { id: "ferramentas", title: "Ferramentas", icon: Calculator, items: ["Calculadoras", "Farmacologia", "Exames", "Dicionário"] },
  { id: "aprendizado", title: "Pesquisa e Aprendizado", icon: Microscope, items: ["Pesquisa científica", "Professor IA", "Simulados"] },
];

const itemIcons: Record<string, typeof Home> = {
  "Início": Home, "Medicina IA": MessageSquare, "SOAP Pro": ClipboardList,
  "Passagem de Plantão": ArrowLeftRight, "Criar artigos": FileText, "Redes sociais": MessageSquare,
  "Calculadoras": Calculator, "Farmacologia": Pill, "Exames": Activity, "Dicionário": BookOpen,
  "Pesquisa científica": Search, "Professor IA": GraduationCap, "Simulados": CheckCircle,
};

const profileLabels: Record<MedicineProfile, string> = {
  plantao: "Plantão Profissional",
  estudante: "Plantão Estudante",
  residencia: "Plantão Residente",
};

function MedicineDashboard() {
  const { profile, setProfile } = useMedicineProfileControls();
  const navigate = useNavigate();
  const [activeGroup, setActiveGroup] = useState("principal");
  const [activeItem, setActiveItem] = useState("Medicina IA");
  const [expanded, setExpanded] = useState<string[]>(["principal", "producao", "ferramentas", "aprendizado"]);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [dark, setDark] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Array<{ id: string; role: "user" | "assistant"; content: string }>>([]);
  const [showAttach, setShowAttach] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, busy]);

  function chooseItem(group: string, item: string) {
    setActiveGroup(group);
    setActiveItem(item);
    setMobileNav(false);
    if (item === "Novo atendimento" || item === "Início" || item === "Medicina IA") setMessages([]);
    if (item !== "Novo atendimento" && item !== "Início" && item !== "Medicina IA" && item !== "Histórico") {
      setInput((old) => old || ("Quero usar o módulo " + item + ". Explique como posso começar e quais informações devo fornecer."));
    }
  }

  function toggleGroup(id: string) {
    setExpanded((current) => current.includes(id) ? current.filter((x) => x !== id) : [...current, id]);
  }

  async function sendMessage(event?: FormEvent) {
    event?.preventDefault();
    const message = input.trim();
    if (!message || busy) return;
    setInput("");
    setBusy(true);
    const userId = crypto.randomUUID();
    const assistantId = crypto.randomUUID();
    setMessages((current) => [...current, { id: userId, role: "user", content: message }, { id: assistantId, role: "assistant", content: "" }]);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        setMessages((current) => current.filter((m) => m.id !== assistantId));
        toast.error("Entre na sua conta para conversar com a Medicina IA.");
        navigate({ to: "/auth" });
        return;
      }
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ message: "[Chequetto Medicina Pro | Modo: " + profileLabels[profile] + " | Módulo: " + activeItem + "]\n" + message, language: "pt-BR" }),
      });
      if (!response.ok || !response.body) {
        const payload = await response.json().catch(() => ({})) as { error?: string };
        if (response.status === 402 || payload.error === "DAILY_LIMIT") {
          setMessages((current) => current.filter((m) => m.id !== assistantId));
          toast.error("Você atingiu o limite de mensagens do seu plano hoje.");
          return;
        }
        throw new Error(payload.error || "Não foi possível iniciar a conversa.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      while (true) {
        const result = await reader.read();
        if (result.done) break;
        answer += decoder.decode(result.value, { stream: true });
        setMessages((current) => current.map((m) => m.id === assistantId ? { ...m, content: answer } : m));
      }
    } catch (error) {
      setMessages((current) => current.map((m) => m.id === assistantId ? { ...m, content: "Não foi possível concluir esta solicitação. Tente novamente." } : m));
      toast.error(error instanceof Error ? error.message : "Falha de conexão.");
    } finally { setBusy(false); }
  }

  return (
    <div className={"medicina-app" + (dark ? " medicina-dark" : "")}>
      <header className="med-topbar">
        <div className="med-brand">
          <button className="med-mobile-menu" onClick={() => setMobileNav((v) => !v)} aria-label="Abrir menu">{mobileNav ? <X /> : <Menu />}</button>
          <img className="med-brand-logo" src={logoUrl} alt="Chequetto Medicina Pro" />
        </div>
        <div className="med-hero-hipocrates" role="img" aria-label="Estátua de Hipócrates" />
        <div className="med-hero-slogan">Inteligência médica com revisão documental e <strong>segurança em cada etapa.</strong></div>
        <div className="med-hero-security"><ShieldCheck size={29} /><div><strong>Segurança Jurídica<br />com IA</strong><span>Sua produção médica<br />sempre segura.</span></div></div>
        <div className="med-hero-caduceus" role="img" aria-label="Caduceu de Hermes" />
        <div className="med-auth-actions">
          <Link to="/auth" className="med-auth-login">↳ Entrar</Link>
          <Link to="/auth" className="med-auth-create">♙ Criar Conta</Link>
        </div>
      </header>

      <div className="med-layout">
        <aside className={"med-sidebar" + (mobileNav ? " med-sidebar-open" : "")}>
          <div className="med-profile-card">
            <span className="med-profile-avatar"><UserRound size={21} /></span>
            <div><strong>Meu Perfil<br />Doutor(a)</strong><Link to="/settings">Alterar perfil⌄</Link></div>
          </div>
          <nav aria-label="Navegação Medicina Pro">
            {navGroups.map((group) => {
              const GroupIcon = group.icon;
              const isOpen = expanded.includes(group.id);
              return <section className="med-nav-group" key={group.id}>
                <button className="med-nav-title" onClick={() => toggleGroup(group.id)} aria-expanded={isOpen}>
                  <span>{group.title}</span>{isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                </button>
                {isOpen && <div className="med-subnav">{group.items.map((item) => {
                  const ItemIcon = itemIcons[item] || MessageSquare;
                  const selected = activeItem === item;
                  return <button key={item} className={selected ? "is-active" : ""} onClick={() => chooseItem(group.id, item)}>
                    <ItemIcon size={14} /><span>{item}</span>
                  </button>;
                })}</div>}
              </section>;
            })}
          </nav>
          <button className="med-history-toggle" onClick={() => setHistoryExpanded((v) => !v)} aria-expanded={historyExpanded}>
            {historyExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />} <History size={14} /> Histórico de conversas
          </button>
          {historyExpanded && <div className="med-history-empty">Suas conversas recentes aparecerão aqui.</div>}
          <button className="med-library-button" onClick={() => chooseItem("biblioteca", "Minha biblioteca")}><Library size={15} /> Minha biblioteca</button>
        </aside>

        <main className="med-main">
          <div className="med-page-heading">
            <div className="med-heading-brand">
              <span className="med-brain-sprite" role="img" aria-label="Cérebro" />
              <div><h1>Medicina IA</h1><p>Seu assistente médico inteligente</p></div>
            </div>
            <span className="med-status"><i /> Aguardando integração</span>
          </div>

          <div className="med-mode-switch" role="group" aria-label="Modo de atendimento">
            {(["plantao", "estudante", "residencia"] as MedicineProfile[]).map((mode) => (
              <button key={mode} onClick={() => setProfile(mode)} className={profile === mode ? "is-active" : ""}>
                {mode === "plantao" ? <Stethoscope size={17} /> : mode === "estudante" ? <GraduationCap size={17} /> : <Home size={17} />}
                {profileLabels[mode]}
              </button>
            ))}
          </div>

          <section className="med-chat-shell">
            {messages.length === 0 ? <div className="med-empty-state">
              <span className="med-chat-bubbles" role="img" aria-label="Balões de diálogo" />
              <h2>Como posso ajudar hoje?</h2>
              <p>Faça uma pergunta, descreva um caso clínico<br />ou solicite um auxílio médico.</p>
            </div> : <div className="med-conversation" aria-live="polite">
              {messages.map((message) => <article key={message.id} className={message.role === "user" ? "med-message med-message-user" : "med-message"}>
                {message.role === "assistant" && <div className="med-message-mark"><Stethoscope size={17} /></div>}
                <div className="med-message-content">{message.content ? <ReactMarkdown>{message.content}</ReactMarkdown> : <span className="med-thinking">Preparando resposta...</span>}</div>
              </article>)}
              <div ref={endRef} />
            </div>}
            <form className="med-composer" onSubmit={sendMessage}>
              <textarea id="med-chat-input" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Digite sua pergunta, descreva um caso clínico ou envie um documento..." rows={2} disabled={busy} />
              <div className="med-composer-footer">
                <div className="med-composer-tools">
                  <button type="button" onClick={() => setShowAttach((v) => !v)} aria-label="Anexar arquivo"><Paperclip size={17} /></button>
                  <button type="button" onClick={() => toast.info("A entrada por voz será conectada nesta etapa.")} aria-label="Entrada por voz"><Mic size={17} /></button>
                  {showAttach && <span className="med-attach-note">Anexos serão habilitados após a integração segura de arquivos.</span>}
                </div>
                <button type="submit" className="med-send" disabled={!input.trim() || busy} aria-label="Enviar mensagem">{busy ? <Activity size={18} className="med-spin" /> : <ArrowLeftRight size={18} />}</button>
              </div>
            </form>
            <p className="med-privacy-note">Ferramenta de apoio à informação e ao estudo. Não substitui consulta, exame clínico ou decisão do médico responsável. Verifique sempre as fontes.</p>
          </section>
        </main>

        <aside className="med-right-panel">
          <h2>Visão Geral da Sessão <Activity size={15} /></h2>
          <button className="med-overview-card" onClick={() => toast.info("Status do plantão: integração pendente.")}><strong>Status do Plantão</strong><span>Integração pendente</span><ChevronRight size={15} /></button>
          <button className="med-overview-card" onClick={() => chooseItem("principal", "Medicina IA")}><strong>Caso Clínico Recente</strong><span>Nenhum caso ativo</span><ChevronRight size={15} /></button>
          <button className="med-overview-card" onClick={() => toast.info("O envio de documentos será habilitado na integração.")}><strong>Documentos Analisados</strong><span>Envio de documentos<br />indisponível nesta versão</span><ChevronRight size={15} /></button>
          <button className="med-new-consultation" onClick={() => chooseItem("principal", "Novo atendimento")}><Plus size={17} /> Nova consulta com IA</button>
        </aside>
      </div>
    </div>
  );
}
