import { createFileRoute } from "@tanstack/react-router";

const lençolImage =
  "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=80";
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
              <h2 className="text-sm font-black leading-tight sm:text-2xl">
                Jogo de Lençóis
              </h2>
              <div className="mt-2 text-xl font-black tracking-tight text-[#df4938] sm:mt-5 sm:text-4xl">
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
            <div className="relative flex h-28 items-center justify-center overflow-hidden bg-gradient-to-br from-[#dff5f1] via-[#b9e8e2] to-[#7ccfc5] sm:h-64">
              <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/30 sm:h-48 sm:w-48" />
              <div className="absolute -bottom-10 -left-8 h-32 w-32 rounded-full bg-[#3ca99e]/25 sm:h-56 sm:w-56" />
              <span className="relative text-6xl drop-shadow-lg sm:text-9xl" aria-hidden="true">
                🌀
              </span>
              <span className="absolute left-1.5 top-1.5 rounded-full bg-[#183b3a] px-2 py-1 text-[8px] font-extrabold text-white sm:left-4 sm:top-4 sm:px-4 sm:py-2 sm:text-xs">
                OFERTA
              </span>
            </div>
            <div className="flex flex-1 flex-col p-2.5 sm:p-7">
              <h2 className="text-sm font-black leading-tight sm:text-2xl">
                Mangueira Mágica
              </h2>
              <p className="mt-2 text-[10px] leading-snug text-[#65585a] sm:mt-4 sm:text-sm">
                Confira preço e detalhes no TikTok.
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
