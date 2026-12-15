import { useState } from "react";
import { FirstContact } from "@/components/FirstContact";

const WHATSAPP_URL =
  "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Gostaria%20de%20conhecer%20melhor%20a%20Chequetto%20AI.";

const REPRESENTATIVE_URL =
  "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Quero%20participar%20do%20programa%20de%20afiliados%20Chequetto.";

export function VendorLanding() {
  const [chatOpen, setChatOpen] = useState(false);

  return (
    <main className="vendor-image-page">
      <div className="vendor-image-page__canvas">
        <img
          className="vendor-image-page__image"
          src="/images/CHEQETTO%20ALTMA%C3%87OES.jpeg"
          alt="Página principal oficial Chequetto"
          fetchPriority="high"
          draggable={false}
        />

        <a className="vendor-image-page__hotspot" href="/auth?mode=in"
          aria-label="Entrar" style={{ left: "81.4%", top: "1.3%", width: "5.6%", height: "5.4%" }} />
        <a className="vendor-image-page__hotspot" href="/auth?mode=up"
          aria-label="Criar conta" style={{ left: "87.4%", top: "1.3%", width: "7.8%", height: "5.4%" }} />

        <a className="vendor-image-page__hotspot" href={WHATSAPP_URL}
          target="_blank" rel="noopener noreferrer" aria-label="Orçamento gratuito pelo WhatsApp"
          style={{ left: "21.4%", top: "80.8%", width: "32.8%", height: "7.7%" }} />
        <a className="vendor-image-page__hotspot" href={WHATSAPP_URL}
          target="_blank" rel="noopener noreferrer" aria-label="Fale com a gente pelo WhatsApp"
          style={{ left: "55.4%", top: "81.0%", width: "23.3%", height: "6.0%" }} />
        <a className="vendor-image-page__hotspot" href={REPRESENTATIVE_URL}
          target="_blank" rel="noopener noreferrer" aria-label="Seja nosso representante e afiliado"
          style={{ left: "86.8%", top: "81.0%", width: "10.0%", height: "6.0%" }} />

        <div
          className="vendor-explainer-reserved"
          role="link"
          aria-disabled="true"
          aria-label="Vídeo explicativo do Chequetto — link será configurado"
          title="Link do vídeo explicativo reservado para configuração"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
          </svg>
          <span><strong>ASSISTA AO VÍDEO EXPLICATIVO</strong><small>Conheça como a Chequetto funciona</small></span>
        </div>

        <button
          type="button"
          className="vendor-image-page__hotspot vendor-image-page__chat-hotspot"
          onClick={() => setChatOpen(true)}
          aria-label="Clique para escrever no chat da IA Chequetto"
          title="Clique para escrever para a Chequetto"
          style={{ left: "12.2%", top: "90.1%", width: "75.7%", height: "8.9%" }}
        />
      </div>

      {chatOpen && (
        <section className="vendor-chat-overlay" role="dialog" aria-modal="true" aria-label="Atendimento Chequetto AI">
          <button type="button" className="vendor-chat-close" onClick={() => setChatOpen(false)} aria-label="Fechar atendimento">×</button>
          <FirstContact />
        </section>
      )}
    </main>
  );
}
