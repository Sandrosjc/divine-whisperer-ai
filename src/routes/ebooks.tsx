import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Search, ExternalLink, Globe2, LibraryBig } from "lucide-react";

type Book = { title: string; subtitle?: string; language: "Português" | "English"; category: string; store: string; url: string; cover: string; verified: boolean };

const books: Book[] = [
  { title: "O Voo Invisível", subtitle: "Reflexões filosóficas para quem deseja voar por dentro", language: "Português", category: "Filosofia e reflexão", store: "Hotmart", url: "https://hotmart.com/pt-br/marketplace/produtos/o-voo-invisivel/M101884863R", cover: "from-sky-950 to-blue-700", verified: true },
  { title: "Milagre", subtitle: "Milagres na Sarjeta: a fé que renasce nas ruas", language: "Português", category: "Literatura e fé", store: "Google Play Livros", url: "https://play.google.com/store/books/details/Sandro_Chequetto_Milagre?id=cV1rEQAAQBAJ", cover: "from-amber-900 to-orange-600", verified: true },
  { title: "Código 369: O Segredo Universal da Manifestação e da Energia Divina", subtitle: "Desperte o poder criador do universo", language: "Português", category: "Espiritualidade", store: "Clube de Autores", url: "https://clubedeautores.pt/livro/codigo-369-o-segredo-universal-da-manifestacao-e-da-energia-divina", cover: "from-violet-950 to-fuchsia-700", verified: true },
  { title: "A Ciência do Equilíbrio: Cannabis Medicinal", language: "Português", category: "Saúde e ciência", store: "Google Play Livros", url: "https://play.google.com/store/books/details/Sandro_Chequetto_A_ci%C3%AAncia_do_equil%C3%ADbrio?id=BNfVEQAAQBAJ", cover: "from-emerald-950 to-teal-600", verified: true },
  { title: "Transforme Qualquer Espaço em um Jardim Produtivo", language: "Português", category: "Jardinagem", store: "Clube de Autores", url: "https://clubedeautores.pt/livros/autores/59684229000135", cover: "from-green-950 to-lime-600", verified: true },
  { title: "The Quantum Wealth Matrix", subtitle: "Unlocking the Hidden Codes of Prosperity", language: "English", category: "Personal development", store: "Booktopia / Kobo network", url: "https://www.booktopia.com.au/the-quantum-wealth-matrix-unlocking-the-hidden-codes-of-prosperity-sandro-jose-chequetto/ebook/9798232066550.html", cover: "from-indigo-950 to-blue-600", verified: true },
  { title: "WHERE PAIN BECOMES DIRECTION", subtitle: "A Story of Choice, Fracture, and the Path Forward", language: "English", category: "Personal development", store: "Google Play Books", url: "https://play.google.com/store/books/details/Sandro_Jose_Chequetto_WHERE_PAIN_BECOMES_DIRECTION?id=E8YAEgAAQBAJ", cover: "from-slate-900 to-stone-600", verified: true },
  { title: "FREQUENCY OF THE SOUL", subtitle: "How the Right Sound Can Heal Your Anxiety, Restore Your Sleep, and Reconnect You with the Person You Forgot You Were", language: "English", category: "Wellness", store: "Google Play Books", url: "https://play.google.com/store/books/details/SANDRO_CHEQUETTO_FREQUENCY_OF_THE_SOUL?id=w2EAEgAAQBAJ", cover: "from-cyan-950 to-sky-600", verified: true },
  { title: "Growing Gracefully", subtitle: "The Essential Guide to Healthy Hair, Natural Growth, and Timeless Beauty", language: "English", category: "Beauty and wellness", store: "Google Play Books", url: "https://play.google.com/store/books/details/Growing_Gracefully?id=etaxEQAAQBAJ", cover: "from-rose-950 to-pink-600", verified: true },
  { title: "The Unstoppable Brain", subtitle: "The 90-Minute System to Outperform Everyone, Without Sacrificing Your Well-Being", language: "English", category: "Productivity", store: "Google Play Books", url: "https://play.google.com/store/books/details/Unknown_The_Unstoppable_Brain?id=l0H2EQAAQBAJ", cover: "from-blue-950 to-indigo-600", verified: true },
  { title: "Roots of Radiance", subtitle: "Unlock the Secrets to Strong, Shiny, and Thriving Hair Naturally", language: "English", category: "Beauty and wellness", store: "Google Play Books", url: "https://play.google.com/store/books/details/Roots_of_Radiance?id=5c6xEQAAQBAJ", cover: "from-amber-950 to-yellow-600", verified: true },
  { title: "THE HAIR WELLNESS HANDBOOK", subtitle: "Proven Strategies for Stronger, Healthier, and Thicker Hair", language: "English", category: "Beauty and wellness", store: "Google Play Books", url: "https://play.google.com/store/books/details/THE_HAIR_WELLNESS_HANDBOOK?id=3hqyEQAAQBAJ", cover: "from-fuchsia-950 to-rose-600", verified: true },
  { title: "THE EXCUSE AUDIT", subtitle: "Nine Proven Audits That Turn “I Can’t” Into “I Will”", language: "English", category: "Personal development", store: "Google Play Books", url: "https://play.google.com/store/books/details/Sandro_Jose_Chequetto_The_Excuse_Audit?id=rED7EQAAQBAJ", cover: "from-orange-950 to-red-600", verified: true },
  { title: "THE FREQUENCY NO ONE TAUGHT YOU", subtitle: "How to Clear the Static, Reconnect With Yourself, and Tune Into the Life You Were Meant to Live", language: "English", category: "Wellness", store: "Google Play Books", url: "https://play.google.com/store/books/details/Sandro_Jose_Chequetto_THE_FREQUENCY_NO_ONE_TAUGHT?id=Y2EAEgAAQBAJ", cover: "from-teal-950 to-cyan-600", verified: true },
  { title: "111: THE AWAKENING NUMBER", subtitle: "Unlock the Hidden Messages Behind 111 and Step Into the Life You’re Meant to Live", language: "English", category: "Spirituality", store: "Google Play Books", url: "https://play.google.com/store/books/details/Sandro_Jose_Chequetto_111_THE_AWAKENING_NUMBER?id=HhUAEgAAQBAJ", cover: "from-purple-950 to-violet-600", verified: true },
  { title: "NO ONE'S COMING TO SAVE YOU (And That’s Okay)", subtitle: "The Power of Healing Yourself", language: "English", category: "Personal development", store: "Google Play Books", url: "https://play.google.com/store/books/details/Sandro_Jose_Chequetto_NO_ONE_S_COMING_TO_SAVE_YOU?id=HvP_EQAAQBAJ", cover: "from-neutral-900 to-stone-600", verified: true },
  { title: "THE INVISIBLE CITADEL", subtitle: "Mastering Your Emotions Before They Master You", language: "English", category: "Personal development", store: "Google Play Books", url: "https://play.google.com/store/search?q=THE%20INVISIBLE%20CITADEL%20Sandro%20Jose%20Chequetto&c=books", cover: "from-slate-900 to-indigo-700", verified: false },
  { title: "The Inner Atlas", language: "English", category: "Personal development", store: "Google Play Books", url: "https://play.google.com/store/search?q=The%20Inner%20Atlas%20Sandro%20Jose%20Chequetto&c=books", cover: "from-emerald-950 to-cyan-700", verified: false },
  { title: "THE COMFORT TRAP", subtitle: "How Small Wins Become Your Biggest Prison", language: "English", category: "Personal development", store: "Google Play Books", url: "https://play.google.com/store/search?q=THE%20COMFORT%20TRAP%20Sandro%20Jose%20Chequetto&c=books", cover: "from-stone-900 to-amber-700", verified: false },
];

export const Route = createFileRoute("/ebooks")({
  head: () => ({
    meta: [
      { title: "E-books de Sandro Chequetto | Biblioteca Digital" },
      { name: "description", content: "Conheça os e-books de Sandro Chequetto em português e inglês. Encontre suas obras e acesse as livrarias digitais." },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: "Biblioteca Digital | Sandro Chequetto" },
      { property: "og:description", content: "E-books de Sandro Chequetto em português e inglês." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://www.chequetto.online/ebooks" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/ebooks" }],
  }),
  component: EbooksPage,
});

function EbooksPage() {
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<"Todos" | "Português" | "English">("Todos");
  const visibleBooks = useMemo(() => books.filter((book) => {
    const matchesLanguage = language === "Todos" || book.language === language;
    const haystack = [book.title, book.subtitle, book.category, book.store].join(" ").toLocaleLowerCase();
    return matchesLanguage && haystack.includes(query.toLocaleLowerCase().trim());
  }), [query, language]);

  return <main className="min-h-screen bg-[#f8fafc] text-slate-900">
    <section className="relative overflow-hidden bg-[#10243a] px-5 pb-12 pt-12 text-white sm:px-8 sm:pb-16 sm:pt-16">
      <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full border border-[#e5c07b]/20" />
      <div className="pointer-events-none absolute -right-8 -top-12 h-48 w-48 rounded-full border border-[#e5c07b]/20" />
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#e5c07b]/40 px-3 py-1.5 text-xs tracking-[.18em] text-[#f1d7a4]"><LibraryBig size={14}/> BIBLIOTECA DIGITAL</div>
        <p className="mb-2 text-sm font-medium uppercase tracking-[.2em] text-[#e5c07b]">Obras de Sandro Chequetto</p>
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">Ideias que viram páginas. Histórias que atravessam fronteiras.</h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">Explore os e-books publicados por Sandro Chequetto em português e inglês. Escolha uma obra e siga para a livraria digital correspondente.</p>
        <div className="mt-8 flex flex-wrap gap-3 text-sm">
          <span className="rounded-lg border border-white/15 bg-white/5 px-4 py-2">{books.length} obras catalogadas nesta página</span>
          <span className="rounded-lg border border-white/15 bg-white/5 px-4 py-2">Português e English</span>
        </div>
      </div>
    </section>
    <section className="mx-auto max-w-7xl px-5 py-9 sm:px-8 sm:py-12">
      <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#9a7434]">Acervo do autor</p><h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Todos os títulos em um só lugar</h2><p className="mt-2 text-sm text-slate-500">Pesquise por título, tema ou plataforma.</p></div>
        <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
          <label className="relative block flex-1 lg:w-80"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar e-book..." className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none transition focus:border-[#c9a45c] focus:ring-2 focus:ring-[#e5c07b]/20"/></label>
          <div className="flex rounded-xl border border-slate-200 bg-white p-1">
            {(["Todos", "Português", "English"] as const).map((item) => <button key={item} onClick={() => setLanguage(item)} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${language === item ? "bg-[#10243a] text-white" : "text-slate-600 hover:bg-slate-100"}`}>{item}</button>)}
          </div>
        </div>
      </div>
      <p className="mb-5 text-xs text-slate-500">{visibleBooks.length} resultado(s)</p>
      {visibleBooks.length ? <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visibleBooks.map((book) => <article key={book.title} className="group flex min-h-[310px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
          <div className={`relative flex h-40 items-center justify-center overflow-hidden bg-gradient-to-br ${book.cover} p-5 text-center text-white`}>
            <div className="absolute inset-3 rounded-lg border border-white/25"/>
            <div className="relative z-10 max-w-[90%]"><BookOpen className="mx-auto mb-3 opacity-80" size={22}/><p className="line-clamp-4 text-sm font-bold uppercase leading-snug tracking-wide">{book.title}</p><p className="mt-2 text-[10px] tracking-[.18em] text-white/70">SANDRO CHEQUETTO</p></div>
          </div>
          <div className="flex flex-1 flex-col p-4">
            <div className="mb-2 flex flex-wrap gap-2"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{book.language}</span><span className="rounded-full bg-[#fbf5e9] px-2.5 py-1 text-[10px] font-semibold text-[#8b682e]">{book.category}</span></div>
            <h3 className="text-base font-semibold leading-snug text-slate-900">{book.title}</h3>
            {book.subtitle && <p className="mt-1 line-clamp-3 text-xs leading-5 text-slate-500">{book.subtitle}</p>}
            <div className="mt-auto pt-4"><p className="mb-3 text-[11px] text-slate-400">{book.store}{!book.verified ? " · página de busca da loja" : ""}</p><a href={book.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#d6b36c] bg-[#fffaf0] text-xs font-semibold text-[#775a25] transition hover:bg-[#f7edda]">{book.verified ? "Ver e-book na loja" : "Localizar na loja"} <ExternalLink size={14}/></a></div>
          </div>
        </article>)}
      </div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center text-sm text-slate-500">Nenhum e-book encontrado com esse filtro.</div>}
      <div className="mt-10 rounded-2xl border border-[#e5c07b]/60 bg-[#fffaf0] p-5 sm:p-7">
        <div className="flex items-start gap-3"><Globe2 className="mt-1 shrink-0 text-[#9a7434]" size={21}/><div><h3 className="font-semibold text-slate-900">Acervo em atualização</h3><p className="mt-1 text-sm leading-6 text-slate-600">Esta biblioteca reúne títulos encontrados em catálogos públicos. Alguns registros ainda direcionam para a busca da livraria; capas oficiais e links adicionais serão incorporados à medida que forem confirmados.</p><a className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#80602a] underline underline-offset-4" href="https://clubedeautores.pt/livros/autores/59684229000135" target="_blank" rel="noopener noreferrer">Ver página do autor no Clube de Autores <ExternalLink size={13}/></a></div></div>
      </div>
    </section>
    <footer className="border-t border-slate-200 bg-white px-5 py-7 text-center text-xs text-slate-500">© {new Date().getFullYear()} Sandro Chequetto · Biblioteca Digital</footer>
  </main>;
}
