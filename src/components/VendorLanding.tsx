import { useState } from "react";
import { FirstContact } from "@/components/FirstContact";

const CONFIG = {
  whatsapp: "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Gostaria%20de%20conhecer%20melhor%20a%20Chequetto%20AI.",
  representative: "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Quero%20participar%20do%20programa%20de%20afiliados%20Chequetto.",
  youtubeId: "",
  desktopImage: "/images/DARCHEBOOREE%20CHEQETTO%20PC.jpeg",
  mobileImage: "/images/DARCHEBOOREE%20CHEQETTO%20CELULAR.jpeg",
};

export function VendorLanding() {
  const [videoNotice, setVideoNotice] = useState(false);

  return (
    <main className="vendor-homepage">
      <header className="vendor-homepage__header">
        <a className="vendor-homepage__brand" href="/" aria-label="Chequetto início">IA CHEQUETTO</a>
        <nav aria-label="Acesso à conta">
          <a href="/auth?mode=in">Entrar</a>
          <a className="vendor-homepage__signup" href="/auth?mode=up">Criar conta</a>
        </nav>
      </header>

      <div className="vendor-homepage__content">
        <section className="vendor-homepage__visual" aria-label="Dashboard oficial Chequetto">
          <picture>
            <source media="(max-width: 768px)" srcSet={CONFIG.mobileImage} />
            <img src={CONFIG.desktopImage} alt="Dashboard oficial da IA Chequetto" fetchPriority="high" draggable={false} />
          </picture>
        </section>

        <section className="vendor-homepage__actions" aria-label="Ações Chequetto">
          <button type="button" onClick={() => setVideoNotice(true)} className="vendor-homepage__action vendor-homepage__action--video">
            <strong>▶ ASSISTA AO VÍDEO EXPLICATIVO</strong>
            <span>Conheça como a Chequetto funciona</span>
          </button>
          <a className="vendor-homepage__action vendor-homepage__action--quote" href={CONFIG.whatsapp} target="_blank" rel="noopener noreferrer">
            <strong>ORÇAMENTO GRATUITO</strong><span>Converse com nossa equipe</span>
          </a>
          <a className="vendor-homepage__action vendor-homepage__action--whatsapp" href={CONFIG.whatsapp} target="_blank" rel="noopener noreferrer">
            <strong>FALAR PELO WHATSAPP</strong><span>Atendimento direto</span>
          </a>
          <a className="vendor-homepage__action vendor-homepage__action--representative" href={CONFIG.representative} target="_blank" rel="noopener noreferrer">
            <strong>SEJA NOSSO REPRESENTANTE</strong><span>Faça parte da Chequetto</span>
          </a>
        </section>

        <section className="vendor-homepage__chat" aria-label="Atendimento pela IA Chequetto">
          <div className="vendor-homepage__chat-heading">
            <h1>Converse agora com a IA Chequetto</h1>
            <p>Escreva sua mensagem abaixo. O atendimento acontece aqui mesmo, nesta página.</p>
          </div>
          <div className="vendor-homepage__chat-app"><FirstContact /></div>
        </section>
      </div>

      {videoNotice && (
        <div className="vendor-homepage__modal-backdrop" role="presentation" onClick={() => setVideoNotice(false)}>
          <section className="vendor-homepage__modal" role="dialog" aria-modal="true" aria-labelledby="vendor-video-title" onClick={event => event.stopPropagation()}>
            <button type="button" className="vendor-homepage__modal-close" onClick={() => setVideoNotice(false)} aria-label="Fechar">×</button>
            <h2 id="vendor-video-title">Vídeo explicativo</h2>
            <p>O link do vídeo explicativo será configurado aqui em breve.</p>
          </section>
        </div>
      )}
    </main>
  );
}
