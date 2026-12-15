import { Link } from "@tanstack/react-router";
import { ArrowRight, AudioLines, Building2, CheckCircle2, ClipboardList, HeartPulse, MessageCircle, QrCode, ShoppingBag, Smartphone, Store, Wallet } from "lucide-react";

const whatsapp = "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Quero%20um%20or%C3%A7amento%20do%20Vendedor%20QR%20Chequetto.";

const audiences = [
  { icon: Store, title: "COMÉRCIO E SUPERMERCADOS", text: "Prateleiras, ofertas e pedidos sem fila." },
  { icon: HeartPulse, title: "CLÍNICAS E SAÚDE", text: "Dúvidas, agendamentos e pré-atendimento." },
  { icon: ShoppingBag, title: "PADARIAS E RESTAURANTES", text: "Cardápio, pedidos no balcão e delivery." },
  { icon: Building2, title: "ESCRITÓRIOS E SERVIÇOS", text: "Orçamentos, triagem e captação 24h." },
];

const features = [
  { icon: QrCode, title: "NO BALCÃO: ESCANEOU, COMPROU", text: "Atendimento instantâneo no ponto físico por QR Code, sem filas." },
  { icon: Smartphone, title: "ONLINE EM QUALQUER LUGAR: DISPONÍVEL 24H", text: "Vendedor inteligente ativo 24h na internet para todo o país." },
  { icon: Wallet, title: "PEDIDOS & PIX AUTOMATIZADOS", text: "Apresenta produtos, anota pedidos, calcula e recebe na hora." },
  { icon: CheckCircle2, title: "INTEGRAÇÃO COMPLETA COM CRM & ERP", text: "Sincronização automática para sua empresa escalar." },
];

export function VendorLanding() {
  return (
    <main className="vqr-dashboard">
      <header className="vqr-topbar">
        <Link to="/" className="vqr-logo"><span className="vqr-logo-mark">C</span><b>IA CHEQUETTO</b></Link>
        <div className="vqr-top-actions">
          <button type="button" className="vqr-audio" aria-label="Áudio"><AudioLines size={17}/></button>
          <Link to="/auth" search={{ mode: "in" } as never}>Entrar</Link>
          <Link to="/auth" className="vqr-create">Criar conta</Link>
          <span className="vqr-avatar">C</span>
        </div>
      </header>

      <section className="vqr-intro">
        <div className="vqr-kicker">VENDEDOR QR <span>NO BALCÃO E EM QUALQUER LUGAR</span></div>
        <h1>SEU VENDEDOR ONLINE DO BALCÃO VIA QR CODE</h1>
        <h2>VENDEDOR NO BALCÃO · VENDEDOR ONLINE · EM QUALQUER LUGAR</h2>
        <p>Seu cliente escaneia o QR Code no balcão físico ou compra online de onde estiver. A IA vende, tira dúvidas, anota pedidos e recebe pagamentos sem filas.</p>
      </section>

      <section className="vqr-showcase">
        <article className="vqr-scene">
          <div className="vqr-scene-label">NO BALCÃO (FÍSICO)</div>
          <div className="vqr-counter">
            <div className="vqr-qr-panel"><QrCode size={76}/><b>ESCANEIE E COMPRE</b></div>
            <div className="vqr-counter-phone"><Smartphone size={62}/><span>Vendedor QR</span></div>
          </div>
          <p>O cliente aponta a câmera para o QR Code e é atendido na hora.</p>
        </article>
        <div className="vqr-bridge"><ArrowRight size={30}/><b>UM SÓ VENDEDOR</b><span>NO BALCÃO E NO DIGITAL</span></div>
        <article className="vqr-scene">
          <div className="vqr-scene-label">EM QUALQUER LUGAR (VENDEDOR)</div>
          <div className="vqr-digital">
            <div className="vqr-laptop"><div>CHEQUETTO VENDEDOR</div><QrCode size={48}/><b>ATENDIMENTO ONLINE 24H</b></div>
            <Smartphone size={57}/>
          </div>
          <p>Seu vendedor inteligente disponível 24 horas, de qualquer lugar.</p>
        </article>
      </section>

      <section className="vqr-audiences">
        <h3>IDEAL PARA:</h3>
        <div className="vqr-audience-grid">
          {audiences.map(({icon: Icon,title,text}) => <article key={title}><Icon size={25}/><div><b>{title}</b><span>{text}</span></div></article>)}
        </div>
      </section>

      <section className="vqr-features">
        {features.map(({icon: Icon,title,text}) => <article key={title}><Icon size={26}/><div><b>{title}</b><p>{text}</p></div></article>)}
      </section>

      <section className="vqr-representative">
        <div><b>SEJA NOSSO REPRESENTANTE</b><span>Trabalhe conosco e ganhe comissões vendendo automação para empresas.</span></div>
        <a href={whatsapp} target="_blank" rel="noreferrer">Saiba mais <ArrowRight size={16}/></a>
      </section>

      <section className="vqr-bottom-cta">
        <a className="vqr-quote" href={whatsapp}><b>ORÇAMENTO 100% GRATUITO</b><span>Fale direto com nossos especialistas e receba a proposta perfeita para sua empresa!</span></a>
        <a className="vqr-whatsapp" href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={19}/> Fale com a Gente pelo WhatsApp</a>
      </section>

      <div className="vqr-chat-hint"><ClipboardList size={19}/><span>Experimente a Chequetto: conte sobre seu negócio e conheça o Vendedor QR.</span><Link to="/assistente">Conversar com a Chequetto <ArrowRight size={16}/></Link></div>
    </main>
  );
}
