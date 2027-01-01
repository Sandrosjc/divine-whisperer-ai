import { createFileRoute } from "@tanstack/react-router";

const lençolImage =
  "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=80";
const mangueiraImage =
  "https://media.falabella.com/falabellaPE/150889815_01/w%3D1200%2Ch%3D1200%2Cfit%3Dpad";
const lençolLink = "https://vt.tiktok.com/ZS9mxxeDpU84a-GBsbe/";
const mangueiraLink = "https://vt.tiktok.com/ZS9mxx2xwykP5-GRCER/";

export const Route = createFileRoute("/oferta")({
  head: () => ({
    meta: [
      { title: "Ofertas do Dia | Chequetto Ofertas" },
      {
        name: "description",
        content:
          "Jogo de lençóis e mangueira mágica: confira as duas ofertas e compre diretamente no TikTok.",
      },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: "Ofertas do Dia | Chequetto Ofertas" },
      {
        property: "og:description",
        content: "Jogo de lençóis e mangueira mágica. Confira as ofertas no TikTok.",
      },
      { property: "og:image", content: lençolImage },
      { property: "og:url", content: "https://www.chequetto.online/oferta" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/oferta" }],
  }),
  component: OfertaPage,
});

function OfertaPage() {
  return (
    <main className="min-h-screen bg-[#fffaf7] px-2 py-4 text-[#241b1c] sm:px-6 sm:py-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-4 flex items-center justify-between gap-2 sm:mb-7">
          <a href="/" className="text-base font-black tracking-tight text-[#183b3a] sm:text-xl">
            CHEQUETTO <span className="text-[#e45b48]">OFERTAS</span>
          </a>
          <span className="rounded-full bg-[#183b3a] px-2.5 py-1 text-[10px] font-bold tracking-wide text-white sm:px-3 sm:py-1.5 sm:text-xs">
            OFERTAS DO DIA
          </span>
        </header>

        <div className="mb-4 text-center sm:mb-7">
          <h1 className="text-xl font-black tracking-tight text-[#183b3a] sm:text-4xl">
            Escolha sua oferta
          </h1>
          <p className="mt-1 text-xs text-[#76686a] sm:text-base">
            Dois produtos. Um só lugar.
          </p>
        </div>

        <section className="grid grid-cols-2 items-stretch gap-2 sm:gap-6">
          <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white shadow-[0_8px_28px_rgba(68,38,32,0.12)] sm:rounded-[28px]">
            <div className="relative h-28 bg-[#f0e9e4] sm:h-64">
              <img
                src={lençolImage}
                alt="Cama arrumada com jogo de lençóis claros"
                className="h-full w-full object-cover"
                fetchPriority="high"
              />
              <span className="absolute left-1.5 top-1.5 rounded-full bg-[#e94f3d] px-2 py-1 text-[8px] font-extrabold text-white sm:left-4 sm:top-4 sm:px-4 sm:py-2 sm:text-xs">
                OFERTA
              </span>
            </div>
            <div className="flex flex-1 flex-col p-2.5 sm:p-7">
              <h2 className="text-sm font-black leading-tight sm:text-2xl">Jogo de Lençóis</h2>
              <div className="mt-2 text-2xl font-black tracking-tight text-[#df4938] sm:mt-5 sm:text-4xl">
                R$ 19,99
              </div>
              <p className="mt-1 text-[9px] font-semibold leading-tight text-[#23633c] sm:text-sm">
                🚚 Frete grátis
              </p>
              <a
                href={lençolLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto flex min-h-10 w-full items-center justify-center rounded-lg bg-[#e94f3d] px-1 py-2 text-center text-[10px] font-black uppercase text-white shadow sm:mt-6 sm:min-h-14 sm:rounded-xl sm:text-lg"
              >
                🛒 COMPRAR
              </a>
            </div>
          </article>

          <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white shadow-[0_8px_28px_rgba(68,38,32,0.12)] sm:rounded-[28px]">
            <div className="relative h-28 overflow-hidden bg-white sm:h-64">
              <img
                src={mangueiraImage}
                alt="Mangueira mágica expansível verde com pistola de esguicho"
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <span className="absolute left-1.5 top-1.5 rounded-full bg-[#183b3a] px-2 py-1 text-[8px] font-extrabold text-white sm:left-4 sm:top-4 sm:px-4 sm:py-2 sm:text-xs">
                OFERTA
              </span>
            </div>
            <div className="flex flex-1 flex-col p-2.5 sm:p-7">
              <h2 className="text-sm font-black leading-tight sm:text-2xl">Mangueira Mágica</h2>
              <div className="mt-2 text-2xl font-black tracking-tight text-[#df4938] sm:mt-5 sm:text-4xl">
                R$ 19,80
              </div>
              <p className="mt-1 text-[9px] font-extrabold leading-tight text-[#16804a] sm:text-sm">
                🚚 FRETE GRÁTIS PARA TODO O BRASIL
              </p>
              <p className="mt-1 text-[9px] font-black uppercase leading-tight text-[#e94f3d] sm:text-sm">
                🔥 SÓ HOJE!
              </p>
              <a
                href={mangueiraLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto flex min-h-10 w-full items-center justify-center rounded-lg bg-[#16877d] px-1 py-2 text-center text-[10px] font-black uppercase text-white shadow sm:mt-6 sm:min-h-14 sm:rounded-xl sm:text-lg"
              >
                🛒 COMPRAR
              </a>
            </div>
          </article>
        </section>

        <footer className="py-5 text-center text-[10px] text-[#8b7e7d] sm:py-8 sm:text-xs">
          Chequetto Ofertas · Consulte as condições no anúncio original.
        </footer>
      </div>
    </main>
  );
}
