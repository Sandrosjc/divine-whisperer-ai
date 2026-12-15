import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Bot, Building2, CheckCircle2, ClipboardList, Code2, Handshake, HeartPulse, MessageCircle, QrCode, ShoppingCart, Smartphone, Store, Truck, Wallet, Wrench } from "lucide-react";

const whatsapp = "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Quero%20conhecer%20o%20Vendedor%20QR%20Chequetto.";

const benefits = [
  { icon: CheckCircle2, title: "NO BALCÃO: ESCANEOU, COMPROU", text: "Atendimento instantâneo no ponto físico por QR Code, sem filas." },
  { icon: Bot, title: "ONLINE EM QUALQUER LUGAR: DISPONÍVEL 24H", text: "Vendedor inteligente ativo 24 horas na internet para todo o país." },
  { icon: Wallet, title: "PEDIDOS E PIX AUTOMATIZADOS", text: "Apresenta produtos, anota pedidos, calcula e recebe na hora." },
  { icon: Wrench, title: "INTEGRAÇÃO COMPLETA COM CRM & ERP", text: "Sincronização automática para sua empresa escalar." },
];

const audiences = [
  { icon: ShoppingCart, title: "COMÉRCIO E SUPERMERCADOS", text: "Prateleiras, ofertas e pedidos sem fila." },
  { icon: HeartPulse, title: "CLÍNICAS & SAÚDE", text: "Dúvidas, agendamentos e pré-atendimento." },
  { icon: Store, title: "PADARIAS & RESTAURANTES", text: "Cardápio, pedidos no balcão e delivery." },
  { icon: Building2, title: "ESCRITÓRIOS & SERVIÇOS", text: "Orçamentos, triagem e captação 24h." },
];

export function VendorLanding() {
  return (
    <main className="vendor-page">
      <header className="vendor-header">
        <Link to="/" className="vendor-brand"><span className="vendor-mark">C</span><span>IA <b>CHEQUETTO</b></span></Link>
        <div className="vendor-header-actions">
          <span className="vendor-online"><i /> SISTEMA ONLINE</span>
          <Link to="/auth" search={{ mode: "in" } as never}>Entrar</Link>
          <Link className="vendor-signup" to="/auth">Criar conta</Link>
        </div>
      </header>

      <section className="vendor-hero">
        <div className="vendor-portrait" aria-hidden="true"><div className="vendor-portrait-orbit"><Bot size={76}/><span>IA</span></div><p>SEU NEGÓCIO<br/><strong>ATENDIDO 24H</strong></p></div>
        <div className="vendor-hero-main">
          <span className="vendor-eyebrow">VENDEDOR QR — NO BALCÃO E EM QUALQUER LUGAR</span>
          <h1>SEU VENDEDOR ONLINE DO BALCÃO VIA QR CODE</h1>
          <h2>VENDEDOR NO BALCÃO · VENDEDOR ONLINE · EM QUALQUER LUGAR</h2>
          <p>Seu cliente escaneia o QR Code no balcão físico ou compra online de onde estiver — Inteligência Artificial que vende, tira dúvidas, anota pedidos e recebe pagamentos sem filas.</p>
          <div className="vendor-demo-grid">
            <article className="vendor-demo-card">
              <h3>NO BALCÃO (FÍSICO)</h3>
              <div className="vendor-demo-visual"><div className="vendor-qr"><QrCode size={76}/><small>ESCANEIE AQUI</small></div><Smartphone size={62}/></div>
              <p>Escaneie no balcão e compre na hora.</p>
            </article>
            <div className="vendor-transfer"><ArrowUpRight size={30}/><b>UM SÓ VENDEDOR</b><span>NO BALCÃO E NO DIGITAL</span></div>
            <article className="vendor-demo-card">
              <h3>EM QUALQUER LUGAR (VENDEDOR)</h3>
              <div className="vendor-demo-visual vendor-online-visual"><div className="vendor-screen"><div className="vendor-screen-top">CHEQUETTO VENDEDOR</div><QrCode size={48}/><span>Vendedor online em qualquer lugar</span></div><Smartphone size={58}/></div>
              <p>Seu vendedor digital disponível 24 horas.</p>
            </article>
          </div>
        </div>
        <aside className="vendor-audience">
          <h3>IDEAL PARA:</h3>
          {audiences.map(({icon: Icon,title,text}) => <div className="vendor-audience-item" key={title}><Icon size={23}/><div><b>{title}</b><span>{text}</span></div></div>)}
        </aside>
      </section>

      <section className="vendor-benefits">
        {benefits.map(({icon: Icon,title,text}) => <article className="vendor-benefit" key={title}><Icon size={27}/><div><b>{title}</b><p>{text}</p></div></article>)}
        <a className="vendor-representative" href={whatsapp} target="_blank" rel="noreferrer"><Handshake size={30}/><b>SEJA NOSSO REPRESENTANTE</b><span>Trabalhe conosco e ganhe comissões vendendo automação para empresas.</span><em>Saiba mais <ArrowUpRight size={15}/></em></a>
      </section>

      <section className="vendor-cta-row">
        <a className="vendor-free-quote" href={whatsapp}><b>☆ ORÇAMENTO 100% GRATUITO ☆</b><span>Fale direto com nossos especialistas e receba a proposta perfeita para sua empresa!</span></a>
        <a className="vendor-whatsapp" href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={20}/> Fale com a Gente pelo WhatsApp</a>
      </section>

      <section className="vendor-bottom">
        <div><span className="vendor-bottom-icon"><ClipboardList size={23}/></span><b>Atendimento inteligente para seu negócio</b><p>Uma solução para receber clientes, organizar pedidos e agilizar vendas.</p></div>
        <Link to="/assistente" className="vendor-chat-link"><MessageCircle size={19}/> Conversar com a Chequetto agora <ArrowUpRight size={17}/></Link>
      </section>
      <footer className="vendor-footer"><span>IA CHEQUETTO · VENDEDOR QR</span><nav><Link to="/sobre">Sobre</Link><Link to="/faq">Como funciona</Link><Link to="/termos">Termos</Link><Link to="/assistente">Assistente IA</Link></nav></footer>
    </main>
  );
}
