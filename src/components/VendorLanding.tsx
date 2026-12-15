import { FirstContact } from "@/components/FirstContact";

const CONFIG = {
  whatsapp: "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Gostaria%20de%20conhecer%20melhor%20a%20Chequetto%20AI.",
  representative: "https://wa.me/5528999038527?text=Ol%C3%A1%21%20Quero%20participar%20do%20programa%20de%20afiliados%20Chequetto.",
  videoUrl: "",
  desktopImage: "/images/DARCHEBOOREE%20CHEQETTO%20PC.jpeg",
  mobileImage: "/images/DARCHEBOOREE%20CHEQETTO%20CELULAR.jpeg",
};

export function VendorLanding() {
  return (
    <main className="vendor-image-page">
      <style>{`
        .vendor-image-page__login { left:81.7%; top:1.3%; width:5.2%; height:5.2%; }
        .vendor-image-page__signup { left:87.5%; top:1.3%; width:7.6%; height:5.2%; }
        .vendor-image-page__avatar { left:95.6%; top:1.3%; width:2.7%; height:5.2%; }
        .vendor-image-page__video { left:1.9%; top:68.5%; width:26.3%; height:8.2%; }
        .vendor-image-page__quote { left:29.4%; top:68.5%; width:19.7%; height:8.2%; }
        .vendor-image-page__whatsapp { left:50.2%; top:68.5%; width:23.8%; height:8.2%; }
        .vendor-image-page__representative { left:75%; top:68.5%; width:23.1%; height:8.2%; }
        @media (max-width: 768px) {
          .vendor-image-page__login { left:65.5%; top:1.1%; width:9.5%; height:4.2%; }
          .vendor-image-page__signup { left:76.2%; top:1.1%; width:14.3%; height:4.2%; }
          .vendor-image-page__avatar { left:91.8%; top:1.1%; width:4.7%; height:4.2%; }
          .vendor-image-page__video { left:3.4%; top:64.9%; width:45.6%; height:4.7%; }
          .vendor-image-page__quote { left:50.8%; top:64.9%; width:45.6%; height:4.7%; }
          .vendor-image-page__whatsapp { left:3.4%; top:70.7%; width:45.6%; height:4.8%; }
          .vendor-image-page__representative { left:50.8%; top:70.7%; width:45.6%; height:4.8%; }
        }
      `}</style>
      <div className="vendor-image-page__canvas">
        <picture className="vendor-image-page__picture">
          <source media="(max-width: 768px)" srcSet={CONFIG.mobileImage} />
          <img className="vendor-image-page__image" src={CONFIG.desktopImage} alt="Dashboard oficial da IA Chequetto" fetchPriority="high" draggable={false} />
        </picture>

        <a className="vendor-image-page__hotspot vendor-image-page__login" href="/auth?mode=in" aria-label="Entrar" />
        <a className="vendor-image-page__hotspot vendor-image-page__signup" href="/auth?mode=up" aria-label="Criar conta" />
        <a className="vendor-image-page__hotspot vendor-image-page__avatar" href="/dashboard" aria-label="Abrir meu perfil" />

        <a className="vendor-image-page__hotspot vendor-image-page__video" href={CONFIG.videoUrl || "#video-indisponivel"} onClick={event => { if (!CONFIG.videoUrl) { event.preventDefault(); window.alert("O endereço do vídeo explicativo ainda precisa ser configurado."); } }} aria-label="Assistir ao vídeo explicativo" />
        <a className="vendor-image-page__hotspot vendor-image-page__quote" href={CONFIG.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Solicitar orçamento gratuito pelo WhatsApp" />
        <a className="vendor-image-page__hotspot vendor-image-page__whatsapp" href={CONFIG.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Falar com a Chequetto pelo WhatsApp" />
        <a className="vendor-image-page__hotspot vendor-image-page__representative" href={CONFIG.representative} target="_blank" rel="noopener noreferrer" aria-label="Seja nosso representante" />

        <div className="vendor-image-page__chat-runtime" aria-label="Chat da IA Chequetto">
          <FirstContact edition="pt" />
        </div>
      </div>
    </main>
  );
}
