import { createFileRoute } from "@tanstack/react-router";

const productImage =
  "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1600&q=85";
const productLink = "https://vt.tiktok.com/ZS9mxyBMGfXYV-Pvs0d/";

export const Route = createFileRoute("/oferta")({
  head: () => ({
    meta: [
      { title: "Jogo de Lençóis por R$ 19,99 | Chequetto Ofertas" },
      {
        name: "description",
        content:
          "Oferta especial: jogo de lençóis por R$ 19,99, com frete grátis para todo o Brasil. Confira a oferta Chequetto.",
      },
      { name: "robots", content: "index, follow" },
      { property: "og:type", content: "product" },
      { property: "og:title", content: "Jogo de Lençóis por R$ 19,99 | Chequetto Ofertas" },
      {
        property: "og:description",
        content: "Só hoje por R$ 19,99. Frete grátis para todo o Brasil.",
      },
      { property: "og:image", content: productImage },
      { property: "og:url", content: "https://www.chequetto.online/oferta" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: productImage },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/oferta" }],
  }),
  component: OfertaPage,
});

function OfertaPage() {
  return (
    <main className="min-h-screen bg-[#fffaf7] px-4 py-7 text-[#241b1c] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex items-center justify-between gap-3">
          <a href="/" className="text-lg font-black tracking-tight text-[#183b3a]">
            CHEQUETTO <span className="text-[#e45b48]">OFERTAS</span>
          </a>
          <span className="rounded-full bg-[#183b3a] px-3 py-1.5 text-xs font-bold tracking-wide text-white">
            OFERTA DO DIA
          </span>
        </header>

        <section className="overflow-hidden rounded-[28px] bg-white shadow-[0_18px_60px_rgba(68,38,32,0.12)]">
          <div className="grid md:grid-cols-[1.08fr_.92fr]">
            <div className="relative min-h-[290px] bg-[#f0e9e4] sm:min-h-[440px]">
              <img
                src={productImage}
                alt="Cama arrumada com jogo de lençóis claros"
                className="absolute inset-0 h-full w-full object-cover"
                fetchPriority="high"
              />
              <div className="absolute left-4 top-4 rounded-full bg-[#e94f3d] px-4 py-2 text-sm font-extrabold text-white shadow-lg">
                SÓ HOJE
              </div>
            </div>

            <div className="flex flex-col justify-center p-6 sm:p-10">
              <p className="mb-3 text-xs font-extrabold uppercase tracking-[.22em] text-[#d34c3c]">
                Oferta especial Chequetto
              </p>
              <h1 className="text-3xl font-black leading-tight sm:text-4xl">
                Jogo de Lençóis
              </h1>
              <p className="mt-3 text-base text-[#65585a]">
                Renove sua cama e aproveite esta oferta por tempo limitado.
              </p>

              <div className="mt-7 flex items-end gap-3">
                <span className="text-sm font-semibold text-[#8b7e7d] line-through">
                  Oferta por tempo limitado
                </span>
              </div>
              <div className="mt-1 text-5xl font-black tracking-tight text-[#df4938]">
                R$ 19,99
              </div>

              <div className="mt-5 flex items-center gap-2 rounded-2xl bg-[#eaf5ed] px-4 py-3 font-bold text-[#23633c]">
                <span aria-hidden="true">🚚</span>
                Frete grátis para todo o Brasil
              </div>

              <a
                href={productLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 flex min-h-[72px] w-full items-center justify-center rounded-2xl bg-[#e94f3d] px-6 py-5 text-center text-2xl font-black uppercase tracking-wide text-white shadow-[0_10px_25px_rgba(233,79,61,0.32)] transition hover:bg-[#cf3e30] focus:outline-none focus:ring-4 focus:ring-[#e94f3d]/30"
              >
                🛒 COMPRAR AGORA NO TIKTOK
              </a>

              <p className="mt-5 text-center text-xs text-[#8b7e7d]">
                Compartilhe com sua família e seus amigos.
              </p>
            </div>
          </div>
        </section>

        <footer className="py-7 text-center text-xs text-[#8b7e7d]">
          Chequetto Ofertas · Consulte as condições da oferta no anúncio original.
        </footer>
      </div>
    </main>
  );
}
