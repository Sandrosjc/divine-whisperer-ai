import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import {
  Activity, ArrowLeftRight, BookOpen, Calculator, CheckCircle, ChevronDown, ChevronRight,
  ClipboardList, FileText, GraduationCap, LayoutDashboard, Library, Menu, MessageSquare,
  Mic, Microscope, Paperclip, Pill, Plus, Search, SendHorizontal, Settings, ShieldCheck,
  Stethoscope, X
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMedicineProfileControls, type MedicineProfile } from "@/lib/medicina-context";

export const Route = createFileRoute("/medicina/")({ component: MedicineDashboard });

const navGroups = [
  { id: "inicio", title: "Início", icon: LayoutDashboard, items: ["Visão geral"] },
  { id: "ia", title: "Medicina IA", icon: MessageSquare, items: ["Novo atendimento", "Histórico"] },
  { id: "producao", title: "Produção Médica", icon: FileText, items: ["SOAP Pro", "Passagem de Plantão Pro", "Artigos científicos", "Conteúdo para redes sociais", "Documentos médicos", "Apresentações", "Auditoria e Segurança Documental IA"] },
  { id: "ferramentas", title: "Ferramentas Médicas", icon: Calculator, items: ["Calculadoras médicas", "Farmacologia", "Análise de exames", "Dicionário médico", "Anatomia", "Especialidades", "Casos clínicos"] },
  { id: "aprendizado", title: "Pesquisa e Aprendizado", icon: Microscope, items: ["Pesquisa científica", "Professor IA", "Simulados", "Flashcards", "Plano de estudos"] },
  { id: "biblioteca", title: "Minha Biblioteca", icon: Library, items: ["Materiais salvos", "Favoritos"] },
];
const profileLabels: Record<MedicineProfile, string> = { plantao: "Plantão", estudante: "Estudante", residencia: "Residência" };
const quickTools = [
  { title: "SOAP Pro", detail: "Estruture uma evolução clínica", icon: ClipboardList, prompt: "Ajude-me a estruturar uma nota SOAP educacional, com campos para revisão e aprovação do profissional." },
  { title: "Passagem de Plantão", detail: "Organize uma passagem segura", icon: ArrowLeftRight, prompt: "Monte um modelo SBAR para passagem de plantão, com campos editáveis e checklist de conferência." },
  { title: "Calculadoras", detail: "Apoio ao cálculo clínico", icon: Calculator, prompt: "Explique quais calculadoras clínicas podem ajudar neste contexto, suas variáveis e limitações." },
  { title: "Pesquisa científica", detail: "Apoio à leitura crítica", icon: Microscope, prompt: "Ajude-me a formular uma pergunta PICO e estruturar uma busca científica." },
];

function MedicineDashboard() {
  const { profile, setProfile } = useMedicineProfileControls();
  const navigate = useNavigate();
  const [activeGroup, setActiveGroup] = useState("ia");
  const [activeItem, setActiveItem] = useState("Novo atendimento");
  const [expanded, setExpanded] = useState<string[]>(["ia", "producao", "ferramentas"]);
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
    if (item === "Novo atendimento") setMessages([]);
    if (item !== "Novo atendimento" && item !== "Visão geral" && item !== "Histórico") {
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
          <div className="med-brand-mark"><Stethoscope size={22} /></div>
          <div><strong>Chequetto <span>Medicina Pro</span></strong><small>Inteligência médica em um só lugar</small></div>
        </div>
        <div className="med-top-actions">
          <span className="med-secure"><ShieldCheck size={15} /> Ambiente de apoio profissional</span>
          <button className="med-icon-button" onClick={() => setDark((v) => !v)} aria-label="Alternar tema">{dark ? "☀" : "◐"}</button>
          <Link to="/settings" className="med-icon-button" aria-label="Configurações"><Settings size={18} /></Link>
          <Link to="/dashboard" className="med-user-avatar" aria-label="Minha conta">M</Link>
        </div>
      </header>
      <div className="med-layout">
        <aside className={"med-sidebar" + (mobileNav ? " med-sidebar-open" : "")}>
          <button className="med-new-chat" onClick={() => chooseItem("ia", "Novo atendimento")}><Plus size={17} /> Novo atendimento</button>
          <button className="med-search" onClick={() => { setInput(""); document.getElementById("med-chat-input")?.focus(); }}><Search size={16} /> Pesquisar</button>
          <nav aria-label="Navegação Medicina Pro">
            {navGroups.map((group) => {
              const Icon = group.icon;
              const isOpen = expanded.includes(group.id);
              const selected = activeGroup === group.id;
              return <div className="med-nav-group" key={group.id}>
                <button className={"med-nav-heading" + (selected ? " is-selected" : "")} onClick={() => { setActiveGroup(group.id); toggleGroup(group.id); }}>
                  <Icon size={17} /><span>{group.title}</span>{isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                </button>
                {isOpen && <div className="med-subnav">{group.items.map((item) => <button key={item} className={activeItem === item ? "is-active" : ""} onClick={() => chooseItem(group.id, item)}>{item}</button>)}</div>}
              </div>;
            })}
          </nav>
          <div className="med-sidebar-bottom">
            <button onClick={() => navigate({ to: "/settings" })}><Settings size={17} /> Configurações</button>
            <p><ShieldCheck size={14} /> Trate informações clínicas com confidencialidade.</p>
          </div>
        </aside>
        <main className="med-main">
          <div className="med-page-heading">
            <div><span className="med-eyebrow">CHEQUETTO MEDICINA PRO</span><h1>{activeItem === "Novo atendimento" ? "Medicina IA" : activeItem}</h1><p>Assistência inteligente para estudo, organização e apoio à prática profissional.</p></div>
            <div className="med-mode-switch" role="group" aria-label="Modo de uso">
              {(["plantao", "estudante", "residencia"] as MedicineProfile[]).map((mode) => <button key={mode} onClick={() => setProfile(mode)} className={profile === mode ? "is-active" : ""}>{profileLabels[mode]}</button>)}
            </div>
          </div>
          {messages.length === 0 ? <>
            <section className="med-welcome">
              <div className="med-welcome-symbol"><Stethoscope size={34} /></div>
              <div><span>ASSISTENTE MÉDICO INTELIGENTE</span><h2>Como posso ajudar hoje?</h2><p>Converse sobre temas médicos, organize informações e aprofunde seus estudos. Revise toda resposta antes de qualquer aplicação clínica.</p></div>
            </section>
            <section className="med-quick-tools" aria-label="Atalhos médicos">
              {quickTools.map((tool) => { const Icon = tool.icon; return <button key={tool.title} className="med-quick-card" onClick={() => { setActiveItem(tool.title); setInput(tool.prompt); document.getElementById("med-chat-input")?.focus(); }}>
                <span className="med-quick-icon"><Icon size={19} /></span><strong>{tool.title}</strong><small>{tool.detail}</small><ChevronRight size={16} className="med-quick-arrow" />
              </button>; })}
            </section>
            <div className="med-suggestion-label">SUGESTÕES PARA COMEÇAR</div>
            <div className="med-suggestions">{["Explique um conceito médico de forma objetiva", "Ajude-me a revisar um exame laboratorial", "Crie um plano de estudo para esta semana"].map((suggestion) => <button key={suggestion} onClick={() => setInput(suggestion)}>{suggestion}<ArrowLeftRight size={14} /></button>)}</div>
          </> : <section className="med-conversation" aria-live="polite">
            {messages.map((message) => <article key={message.id} className={message.role === "user" ? "med-message med-message-user" : "med-message"}>
              {message.role === "assistant" && <div className="med-message-mark"><Stethoscope size={17} /></div>}
              <div className="med-message-content">{message.content ? <ReactMarkdown>{message.content}</ReactMarkdown> : <span className="med-thinking">Preparando resposta...</span>}</div>
            </article>)}
            <div ref={endRef} />
          </section>}
          <form className="med-composer" onSubmit={sendMessage}>
            <textarea id="med-chat-input" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Digite sua pergunta médica..." rows={2} disabled={busy} />
            <div className="med-composer-footer">
              <div className="med-composer-tools">
                <button type="button" onClick={() => setShowAttach((v) => !v)} aria-label="Anexar arquivo"><Paperclip size={17} /></button>
                <button type="button" onClick={() => toast.info("A entrada por voz será conectada nesta etapa.")} aria-label="Entrada por voz"><Mic size={17} /></button>
                {showAttach && <span className="med-attach-note">Anexos serão habilitados após a integração segura de arquivos.</span>}
              </div>
              <button type="submit" className="med-send" disabled={!input.trim() || busy}>{busy ? <Activity size={17} className="med-spin" /> : <SendHorizontal size={17} />} Enviar</button>
            </div>
          </form>
          <p className="med-privacy-note"><ShieldCheck size={13} /> Não inclua dados que identifiquem pacientes. As respostas exigem revisão humana.</p>
        </main>
        <aside className="med-right-panel">
          <div className="med-panel-title"><div><span>PAINEL DE CONTROLE</span><h2>Visão geral</h2></div><span className="med-online-dot" title="Interface disponível" /></div>
          <section className="med-session-card"><div className="med-session-icon"><Activity size={20} /></div><span>SESSÃO ATUAL</span><strong>{profileLabels[profile]}</strong><small>Modo de contexto selecionado</small></section>
          <section className="med-panel-section"><h3>Seu ambiente</h3><div className="med-panel-row"><span>Área ativa</span><strong>{activeItem}</strong></div><div className="med-panel-row"><span>Mensagens nesta tela</span><strong>{messages.filter((m) => m.role === "user").length}</strong></div></section>
          <section className="med-panel-section"><h3>Acesso rápido</h3>
            <button onClick={() => chooseItem("ferramentas", "Farmacologia")}><Pill size={16} /> Farmacologia <ChevronRight size={15} /></button>
            <button onClick={() => chooseItem("ferramentas", "Casos clínicos")}><ClipboardList size={16} /> Casos clínicos <ChevronRight size={15} /></button>
            <button onClick={() => chooseItem("aprendizado", "Pesquisa científica")}><BookOpen size={16} /> Pesquisa científica <ChevronRight size={15} /></button>
            <button onClick={() => chooseItem("biblioteca", "Materiais salvos")}><Library size={16} /> Minha biblioteca <ChevronRight size={15} /></button>
          </section>
          <section className="med-security-card"><CheckCircle size={18} /><div><strong>Revisão profissional</strong><p>Confirme dados, fontes e decisões antes de usar qualquer conteúdo em atendimento.</p></div></section>
          <div className="med-panel-footer"><GraduationCap size={15} /> Conteúdo educacional e apoio à decisão, não substitui avaliação profissional.</div>
        </aside>
      </div>
    </div>
  );
}
