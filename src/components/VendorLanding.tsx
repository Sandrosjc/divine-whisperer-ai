const WHATSAPP_URL =
  "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Gostaria%20de%20conhecer%20melhor%20a%20Chequetto%20AI.";

const REPRESENTATIVE_URL =
  "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Quero%20participar%20do%20programa%20de%20representantes%20Chequetto.";

export function VendorLanding() {
  return (
    <main className="vendor-image-page">
      <div className="vendor-image-page__canvas">
        <img
          className="vendor-image-page__image"
          src="/images/CHEQUETTO%20ALTMA%C3%87OES.jpeg"
          alt="Página principal oficial Chequetto"
          fetchPriority="high"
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
          target="_blank" rel="noopener noreferrer" aria-label="Seja nosso representante"
          style={{ left: "87.2%", top: "81.1%", width: "8.1%", height: "5.7%" }} />

        <a className="vendor-image-page__hotspot vendor-image-page__chat-hotspot"
          href="/assistente" aria-label="Abrir o chat da IA Chequetto"
          style={{ left: "12.2%", top: "90.1%", width: "75.7%", height: "8.9%" }} />
      </div>
    </main>
  );
}
