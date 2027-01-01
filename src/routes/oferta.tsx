import { createFileRoute } from "@tanstack/react-router";

const lençolImage =
  "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1600&q=85";
const lençolLink = "https://vt.tiktok.com/ZS9mxxeDpU84a-GBsbe/";
const mangueiraLink = "https://vt.tiktok.com/ZS9mxx2xwykP5-GRCER/";

export const Route = createFileRoute("/oferta")({
  head: () => ({
    meta: [
      { title: "Ofertas do Dia | Chequetto Ofertas" },
      {
        name: "description",
        content:
          "Confira as ofertas do Chequetto: jogo de lençóis e mangueira mágica. Acesse cada produto diretamente no TikTok.",
      },
      { name: "robots", content: "index, follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Ofertas do Dia | Chequetto Ofertas" },
      {
        property: "og:description",
        content: "Dois produtos em destaque. Escolha e confira cada oferta no TikTok.",
      },
      { property: "og:image", content: lençolImage },
      { property: "og:url", content: "https://www.chequetto.online/oferta" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: lençolImage },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/oferta" }],
  }),
  component: OfertaPage,
});

function OfertaPage() {
  return (
    <main className="min-h-screen bg-[#fffaf7] px-4 py-7 text-[#241b1c] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex items-center justify-between gap-3">
          <a href="/" className="text-lg font-black tracking-tight text-[#183b3a]">
            CHEQUETTO <span className="text-[#e45b48]">OFERTAS</span>
          </a>
          <span className="rounded-full bg-[#183b3a] px-3 py-1.5 text-xs font-bold tracking-wide text-white">
            OFERTAS DO DIA
          </span>
        </header>

        <div className="mb-8 text-center">
          <h1 className="text-3xl font-black tracking-tight text-[#183b3a] sm:text-4xl">
            Escolha sua oferta
          </h1>
          <p className="mt-2 text-sm text-[#76686a] sm:text-base">
            Confira cada produto e compre diretamente pelo TikTok.
          </p>
        </div>

        <section className="grid items-stretch gap-6 md:grid-cols-2">
          <article className="flex flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_18px_60px_rgba(68,38,32,0.12)]">
            <div className="relative h-64 bg-[#f0e9e4] sm:h-72">
              <img
                src={lençolImage}
                alt="Cama arrumada com jogo de lençóis claros"
                className="h-full w-full object-cover"
                fetchPriority="high"
              />
              <span className="absolute left-4 top-4 rounded-full bg-[#e94f3d] px-4 py-2 text-xs font-extrabold text-white shadow-lg">
                OFERTA EM DESTAQUE
              </span>
            </div>
            <div className="flex flex-1 flex-col p-6 sm:p-8">
              <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#d34c3c]">
                Chequetto Ofertas
              </p>
              <h2 className="mt-2 text-2xl font-black text-[#241b1c] sm:text-3xl">
                Jogo de Lençóis
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#65585a]">
                Renove sua cama e confira os detalhes da oferta diretamente no TikTok.
              </p>
              <div className="mt-5 text-4xl font-black tracking-tight text-[#df4938]">
                R$ 19,99
              </div>
              <p className="mt-1 text-sm font-semibold text-[#23633c]">
                🚚 Frete grátis para todo o Brasil
              </p>
              <a
                href={lençolLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 flex min-h-[64px] w-full items-center justify-center rounded-2xl bg-[#e94f3d] px-5 py-4 text-center text-xl font-black uppercase tracking-wide text-white shadow-[0_10px_25px_rgba(233,79,61,0.28)] transition hover:bg-[#cf3e30] focus:outline-none focus:ring-4 focus:ring-[#e94f3d]/30"
              >
                🛒 COMPRAR LENÇÓIS
              </a>
            </div>
          </article>

          <article className="flex flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_18px_60px_rgba(68,38,32,0.12)]">
            <div className="relative flex h-64 items-center justify-center overflow-hidden bg-gradient-to-br from-[#dff5f1] via-[#b9e8e2] to-[#7ccfc5] sm:h-72">
              <div className="absolute -right-10 -top-12 h-48 w-48 rounded-full bg-white/25" />
              <div className="absolute -bottom-16 -left-10 h-56 w-56 rounded-full bg-[#3ca99e]/20" />
              <span className="relative text-[112px] drop-shadow-lg" aria-hidden="true">
                💦
              </span>
              <span className="absolute left-4 top-4 rounded-full bg-[#183b3a] px-4 py-2 text-xs font-extrabold text-white shadow-lg">
                VEJA A OFERTA
              </span>
            </div>
            <div className="flex flex-1 flex-col p-6 sm:p-8">
              <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#18877e]">
                Chequetto Ofertas
              </p>
              <h2 className="mt-2 text-2xl font-black text-[#241b1c] sm:text-3xl">
                Mangueira Mágica
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#65585a]">
                Confira o preço, as características e as condições diretamente no anúncio do TikTok.
              </p>
              <div className="mt-5 rounded-2xl bg-[#eaf5f3] px-4 py-3 text-sm font-semibold text-[#23635c]">
                Toque no botão para ver o produto.
              </div>
              <a
                href={mangueiraLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 flex min-h-[64px] w-full items-center justify-center rounded-2xl bg-[#16877d] px-5 py-4 text-center text-xl font-black uppercase tracking-wide text-white shadow-[0_10px_25px_rgba(22,135,125,0.25)] transition hover:bg-[#116f67] focus:outline-none focus:ring-4 focus:ring-[#16877d]/30"
              >
                🛒 COMPRAR MANGUEIRA
              </a>
            </div>
          </article>
        </section>

        <footer className="py-8 text-center text-xs text-[#8b7e7d]">
          Chequetto Ofertas · Consulte preços, disponibilidade e condições no anúncio original.
        </footer>
      </div>
    </main>
  );
}
