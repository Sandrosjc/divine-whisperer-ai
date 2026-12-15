const WHATSAPP_URL =
  "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Gostaria%20de%20conhecer%20melhor%20a%20Chequetto%20AI.";

const REPRESENTATIVE_URL =
  "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Quero%20participar%20do%20programa%20de%20afiliados%20Chequetto.";

export function VendorLanding() {
  return (
    <main className="vendor-image-page">
      <div className="vendor-image-page__canvas">
        <img
          className="vendor-image-page__image"
          src="/images/CHEQUETTO%20ALTMA%C3%87OES.jpeg"
          alt="Dashboard oficial Chequetto"
          fetchPriority="high"
        />

        {/* Áreas transparentes sobre os controles que já existem na arte original. */}
        <a
          className="vendor-image-page__hotspot"
          href="/auth?mode=in"
          aria-label="Entrar na sua conta"
          style={{ left: "81.8%", top: "1.4%", width: "5.2%", height: "5.4%" }}
        />
        <a
          className="vendor-image-page__hotspot"
          href="/auth?mode=up"
          aria-label="Criar conta"
          style={{ left: "87.6%", top: "1.4%", width: "7.6%", height: "5.4%" }}
        />
        <a
          className="vendor-image-page__hotspot"
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Fale com a gente pelo WhatsApp"
          style={{ left: "55.5%", top: "81.7%", width: "22.9%", height: "5.5%" }}
        />
        <a
          className="vendor-image-page__hotspot"
          href={REPRESENTATIVE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Saiba mais sobre como ser representante Chequetto"
          style={{ left: "87.1%", top: "81.7%", width: "8.4%", height: "5.5%" }}
        />
        <a
          className="vendor-image-page__hotspot vendor-image-page__chat-hotspot"
          href="/assistente"
          aria-label="Abrir o atendimento da inteligência artificial Chequetto"
          style={{ left: "12.4%", top: "90.0%", width: "75.2%", height: "9.5%" }}
        />
      </div>
    </main>
  );
}
