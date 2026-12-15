import { HomeChatBox } from "@/components/HomeChatBox";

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
      <div className="vendor-image-page__canvas">
        <picture className="vendor-image-page__picture">
          <source media="(max-width: 1023px)" srcSet={CONFIG.mobileImage} />
          <img className="vendor-image-page__image" src={CONFIG.desktopImage} alt="Dashboard oficial da IA Chequetto" fetchPriority="high" draggable={false} />
        </picture>
        <a className="vendor-image-page__hotspot vendor-image-page__login" href="/auth?mode=in" aria-label="Entrar" />
        <a className="vendor-image-page__hotspot vendor-image-page__signup" href="/auth?mode=up" aria-label="Criar conta" />
        <a className="vendor-image-page__hotspot vendor-image-page__avatar" href="/dashboard" aria-label="Abrir meu perfil" />
        <a className="vendor-image-page__hotspot vendor-image-page__video" href={CONFIG.videoUrl || "#video-indisponivel"} onClick={event => { if (!CONFIG.videoUrl) { event.preventDefault(); window.alert("O endereço do vídeo explicativo ainda precisa ser configurado."); } }} aria-label="Assistir ao vídeo explicativo" />
        <a className="vendor-image-page__hotspot vendor-image-page__quote" href={CONFIG.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Solicitar orçamento gratuito pelo WhatsApp" />
        <a className="vendor-image-page__hotspot vendor-image-page__whatsapp" href={CONFIG.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Falar com a Chequetto pelo WhatsApp" />
        <a className="vendor-image-page__hotspot vendor-image-page__representative" href={CONFIG.representative} target="_blank" rel="noopener noreferrer" aria-label="Seja nosso representante" />
        <HomeChatBox />
      </div>
    </main>
  );
}
