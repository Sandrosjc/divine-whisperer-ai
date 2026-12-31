import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Search, ExternalLink, Globe2, LibraryBig, ArrowUpRight, Sparkles, BookMarked, Languages, ChevronRight } from "lucide-react";

type Book = { title: string; subtitle?: string; language: "Português" | "English"; category: string; store: string; url: string; cover: string; verified: boolean };

const books: Book[] = [
  { title: "O Voo Invisível", subtitle: "Reflexões filosóficas para quem deseja voar por dentro", language: "Português", category: "Filosofia e reflexão", store: "Hotmart", url: "https://hotmart.com/pt-br/marketplace/produtos/o-voo-invisivel/M101884863R", cover: "", verified: true },
  { title: "Milagre", subtitle: "Milagres na Sarjeta: a fé que renasce nas ruas", language: "Português", category: "Literatura e fé", store: "Google Play Livros", url: "https://play.google.com/store/books/details/Sandro_Chequetto_Milagre?id=cV1rEQAAQBAJ", cover: "https://books.google.com/books/content?id=cV1rEQAAQBAJ&printsec=frontcover&img=1&zoom=2&source=gbs_api", verified: true },
  { title: "Código 369: O Segredo Universal da Manifestação e da Energia Divina", subtitle: "Desperte o poder criador do universo", language: "Português", category: "Espiritualidade", store: "Clube de Autores", url: "https://clubedeautores.pt/livro/codigo-369-o-segredo-universal-da-manifestacao-e-da-energia-divina", cover: "", verified: true },
  { title: "A Ciência do Equilíbrio: Cannabis Medicinal", language: "Português", category: "Saúde e ciência", store: "Google Play Livros", url: "https://play.google.com/store/books/details/Sandro_Chequetto_A_ci%C3%AAncia_do_equil%C3%ADbrio?id=BNfVEQAAQBAJ", cover: "https://books.google.com/books/content?id=BNfVEQAAQBAJ&printsec=frontcover&img=1&zoom=2&source=gbs_api", verified: true },
  { title: "Transforme Qualquer Espaço em um Jardim Produtivo", language: "Português", category: "Jardinagem", store: "Clube de Autores", url: "https://clubedeautores.pt/livros/autores/59684229000135", cover: "", verified: true },
  { title: "The Quantum Wealth Matrix", subtitle: "Unlocking the Hidden Codes of Prosperity", language: "English", category: "Personal development", store: "Booktopia / Kobo network", url: "https://www.booktopia.com.au/the-quantum-wealth-matrix-unlocking-the-hidden-codes-of-prosperity-sandro-jose-chequetto/ebook/9798232066550.html", cover: "", verified: true },
  { title: "WHERE PAIN BECOMES DIRECTION", subtitle: "A Story of Choice, Fracture, and the Path Forward", language: "English", category: "Personal development", store: "Google Play Books", url: "https://play.google.com/store/books/details/Sandro_Jose_Chequetto_WHERE_PAIN_BECOMES_DIRECTION?id=E8YAEgAAQBAJ", cover: "https://books.google.com/books/content?id=E8YAEgAAQBAJ&printsec=frontcover&img=1&zoom=2&source=gbs_api", verified: true },
  { title: "FREQUENCY OF THE SOUL", subtitle: "How the Right Sound Can Heal Your Anxiety, Restore Your Sleep, and Reconnect You with the Person You Forgot You Were", language: "English", category: "Wellness", store: "Google Play Books", url: "https://play.google.com/store/books/details/SANDRO_CHEQUETTO_FREQUENCY_OF_THE_SOUL?id=w2EAEgAAQBAJ", cover: "https://books.google.com/books/content?id=w2EAEgAAQBAJ&printsec=frontcover&img=1&zoom=2&source=gbs_api", verified: true },
  { title: "Growing Gracefully", subtitle: "The Essential Guide to Healthy Hair, Natural Growth, and Timeless Beauty", language: "English", category: "Beauty and wellness", store: "Google Play Books", url: "https://play.google.com/store/books/details/Growing_Gracefully?id=etaxEQAAQBAJ", cover: "https://books.google.com/books/content?id=etaxEQAAQBAJ&printsec=frontcover&img=1&zoom=2&source=gbs_api", verified: true },
  { title: "The Unstoppable Brain", subtitle: "The 90-Minute System to Outperform Everyone, Without Sacrificing Your Well-Being", language: "English", category: "Productivity", store: "Google Play Books", url: "https://play.google.com/store/books/details/Unknown_The_Unstoppable_Brain?id=l0H2EQAAQBAJ", cover: "https://books.google.com/books/content?id=l0H2EQAAQBAJ&printsec=frontcover&img=1&zoom=2&source=gbs_api", verified: true },
  { title: "Roots of Radiance", subtitle: "Unlock the Secrets to Strong, Shiny, and Thriving Hair Naturally", language: "English", category: "Beauty and wellness", store: "Google Play Books", url: "https://play.google.com/store/books/details/Roots_of_Radiance?id=5c6xEQAAQBAJ", cover: "https://books.google.com/books/content?id=5c6xEQAAQBAJ&printsec=frontcover&img=1&zoom=2&source=gbs_api", verified: true },
  { title: "THE HAIR WELLNESS HANDBOOK", subtitle: "Proven Strategies for Stronger, Healthier, and Thicker Hair", language: "English", category: "Beauty and wellness", store: "Google Play Books", url: "https://play.google.com/store/books/details/THE_HAIR_WELLNESS_HANDBOOK?id=3hqyEQAAQBAJ", cover: "https://books.google.com/books/content?id=3hqyEQAAQBAJ&printsec=frontcover&img=1&zoom=2&source=gbs_api", verified: true },
  { title: "THE EXCUSE AUDIT", subtitle: "Nine Proven Audits That Turn “I Can’t” Into “I Will”", language: "English", category: "Personal development", store: "Google Play Books", url: "https://play.google.com/store/books/details/Sandro_Jose_Chequetto_The_Excuse_Audit?id=rED7EQAAQBAJ", cover: "https://books.google.com/books/content?id=rED7EQAAQBAJ&printsec=frontcover&img=1&zoom=2&source=gbs_api", verified: true },
  { title: "THE FREQUENCY NO ONE TAUGHT YOU", subtitle: "How to Clear the Static, Reconnect With Yourself, and Tune Into the Life You Were Meant to Live", language: "English", category: "Wellness", store: "Google Play Books", url: "https://play.google.com/store/books/details/Sandro_Jose_Chequetto_THE_FREQUENCY_NO_ONE_TAUGHT?id=Y2EAEgAAQBAJ", cover: "https://books.google.com/books/content?id=Y2EAEgAAQBAJ&printsec=frontcover&img=1&zoom=2&source=gbs_api", verified: true },
  { title: "111: THE AWAKENING NUMBER", subtitle: "Unlock the Hidden Messages Behind 111 and Step Into the Life You’re Meant to Live", language: "English", category: "Spirituality", store: "Google Play Books", url: "https://play.google.com/store/books/details/Sandro_Jose_Chequetto_111_THE_AWAKENING_NUMBER?id=HhUAEgAAQBAJ", cover: "https://books.google.com/books/content?id=HhUAEgAAQBAJ&printsec=frontcover&img=1&zoom=2&source=gbs_api", verified: true },
  { title: "NO ONE'S COMING TO SAVE YOU (And That’s Okay)", subtitle: "The Power of Healing Yourself", language: "English", category: "Personal development", store: "Google Play Books", url: "https://play.google.com/store/books/details/Sandro_Jose_Chequetto_NO_ONE_S_COMING_TO_SAVE_YOU?id=HvP_EQAAQBAJ", cover: "https://books.google.com/books/content?id=HvP_EQAAQBAJ&printsec=frontcover&img=1&zoom=2&source=gbs_api", verified: true },
  { title: "THE INVISIBLE CITADEL", subtitle: "Mastering Your Emotions Before They Master You", language: "English", category: "Personal development", store: "Google Play Books", url: "https://play.google.com/store/search?q=THE%20INVISIBLE%20CITADEL%20Sandro%20Jose%20Chequetto&c=books", cover: "", verified: false },
  { title: "The Inner Atlas", language: "English", category: "Personal development", store: "Google Play Books", url: "https://play.google.com/store/search?q=The%20Inner%20Atlas%20Sandro%20Jose%20Chequetto&c=books", cover: "", verified: false },
  { title: "THE COMFORT TRAP", subtitle: "How Small Wins Become Your Biggest Prison", language: "English", category: "Personal development", store: "Google Play Books", url: "https://play.google.com/store/search?q=THE%20COMFORT%20TRAP%20Sandro%20Jose%20Chequetto&c=books", cover: "", verified: false },
];

export const Route = createFileRoute("/ebooks")({
  head: () => ({
    meta: [
      { title: "Biblioteca de Sandro Chequetto | E-books em Português e Inglês" },
      { name: "description", content: "Explore a biblioteca digital de Sandro Chequetto: livros e e-books em português e inglês, com acesso às livrarias e plataformas de publicação." },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: "Biblioteca Digital — Sandro Chequetto" },
      { property: "og:description", content: "Uma coleção de ideias, histórias e conhecimento em português e inglês." },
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
  const [category, setCategory] = useState("Todas");
  const categories = useMemo(() => ["Todas", ...Array.from(new Set(books.map((book) => book.category)))], []);
  const visibleBooks = useMemo(() => books.filter((book) => {
    const matchesLanguage = language === "Todos" || book.language === language;
    const matchesCategory = category === "Todas" || book.category === category;
    const haystack = [book.title, book.subtitle, book.category, book.store].join(" ").toLocaleLowerCase();
    return matchesLanguage && matchesCategory && haystack.includes(query.toLocaleLowerCase().trim());
  }), [query, language, category]);
  const portugueseCount = books.filter((book) => book.language === "Português").length;
  const englishCount = books.filter((book) => book.language === "English").length;
  const featured = books.find((book) => book.title === "O Voo Invisível")!;

  return <main className="min-h-screen bg-[#f7f7f4] text-[#172638]">
    <section className="relative isolate overflow-hidden bg-[#0c2034] text-white">
      <div className="absolute inset-0 -z-10 opacity-30" style={{ backgroundImage: "radial-gradient(circle at 80% 20%, #b58b4c 0, transparent 28%), radial-gradient(circle at 10% 100%, #234b68 0, transparent 40%)" }} />
      <div className="absolute -right-28 top-8 -z-10 h-[420px] w-[420px] rounded-full border border-[#d7b777]/20" />
      <div className="absolute -right-10 top-24 -z-10 h-[280px] w-[280px] rounded-full border border-[#d7b777]/20" />
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-14 pt-10 sm:px-8 sm:pb-20 sm:pt-16 lg:grid-cols-[1.15fr_.85fr]">
        <div>
          <a href="https://www.chequetto.online/" className="mb-10 inline-flex items-center gap-2 text-xs font-semibold tracking-[.2em] text-[#e6c98f] hover:text-white"><LibraryBig size={16}/> CHEQUETTO <span className="text-white/40">/</span> BIBLIOTECA</a>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#d7b777]/40 bg-white/5 px-3 py-1.5 text-[10px] font-semibold tracking-[.2em] text-[#e6c98f]"><Sparkles size={13}/> ACERVO DE AUTOR</div>
          <p className="mb-3 text-sm font-medium uppercase tracking-[.22em] text-[#d7b777]">Sandro Chequetto</p>
          <h1 className="max-w-3xl font-serif text-4xl font-medium leading-[1.08] tracking-tight sm:text-6xl lg:text-[4.3rem]">Histórias, ideias e conhecimento <em className="text-[#e6c98f]">sem fronteiras.</em></h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">Uma biblioteca para descobrir livros que provocam reflexão, despertam possibilidades e atravessam idiomas. Explore as obras em português e inglês.</p>
          <a href="#catalogo" className="mt-8 inline-flex h-12 items-center gap-3 rounded-full bg-[#d7b777] px-6 text-sm font-bold text-[#14283b] shadow-lg shadow-black/20 transition hover:bg-[#ead19f]">Explorar a biblioteca <ArrowUpRight size={17}/></a>
        </div>
        <div className="relative mx-auto flex w-full max-w-[470px] items-center justify-center py-5 lg:justify-end">
          <div className="absolute right-4 top-2 h-64 w-64 rounded-full bg-[#d7b777]/10 blur-3xl" />
          <div className="relative w-[47%] max-w-[190px] -rotate-6 overflow-hidden rounded-md shadow-2xl shadow-black/50 ring-1 ring-white/15">
            <div className="aspect-[2/3] bg-gradient-to-br from-sky-950 via-blue-900 to-slate-800 p-4 text-center text-white">
              <div className="flex h-full flex-col items-center justify-between border border-[#e6c98f]/70 p-3"><span className="text-[8px] tracking-[.28em] text-[#e6c98f]">SANDRO CHEQUETTO</span><div><BookOpen className="mx-auto mb-3 text-[#e6c98f]" size={24}/><span className="font-serif text-xl leading-none">O Voo Invisível</span><p className="mt-3 text-[8px] leading-4 text-white/70">Reflexões para quem deseja voar por dentro</p></div><span className="text-[8px] tracking-[.25em] text-[#e6c98f]">BIBLIOTECA</span></div>
            </div>
          </div>
          <div className="relative -ml-7 mt-16 w-[43%] max-w-[170px] rotate-6 overflow-hidden rounded-md shadow-2xl shadow-black/50 ring-1 ring-white/15">
            <div className="aspect-[2/3] bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-900 p-4 text-center text-white"><div className="flex h-full flex-col items-center justify-between border border-[#d7b777]/70 p-3"><span className="text-[8px] tracking-[.25em] text-[#e6c98f]">SANDRO CHEQUETTO</span><div><Sparkles className="mx-auto mb-3 text-[#e6c98f]" size={23}/><span className="font-serif text-lg leading-tight">Frequency of the Soul</span><p className="mt-3 text-[8px] text-white/70">Listen. Breathe. Reconnect.</p></div><span className="text-[8px] tracking-[.2em] text-[#e6c98f]">ENGLISH EDITION</span></div></div>
          </div>
          <div className="absolute bottom-0 right-0 rounded-full border border-white/15 bg-[#102b43]/90 px-4 py-2 text-xs text-[#e6c98f] shadow-xl"><span className="font-semibold">{books.length} títulos</span> no catálogo</div>
        </div>
      </div>
    </section>

    <section className="border-b border-[#e7e2d8] bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-3 divide-x divide-[#e7e2d8] px-5 py-5 sm:px-8 sm:py-7">
        <div className="px-2 text-center"><p className="font-serif text-2xl text-[#9b753b] sm:text-3xl">{books.length}</p><p className="mt-1 text-[10px] uppercase tracking-[.15em] text-slate-500 sm:text-xs">Obras catalogadas</p></div>
        <div className="px-2 text-center"><p className="font-serif text-2xl text-[#9b753b] sm:text-3xl">{portugueseCount}</p><p className="mt-1 text-[10px] uppercase tracking-[.15em] text-slate-500 sm:text-xs">Em português</p></div>
        <div className="px-2 text-center"><p className="font-serif text-2xl text-[#9b753b] sm:text-3xl">{englishCount}</p><p className="mt-1 text-[10px] uppercase tracking-[.15em] text-slate-500 sm:text-xs">In English</p></div>
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#a17b40]">Uma seleção do autor</p><h2 className="mt-2 font-serif text-3xl sm:text-4xl">Em destaque</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Conheça algumas das obras que fazem parte desta jornada editorial.</p></div>
        <a href="#catalogo" className="inline-flex items-center gap-2 text-sm font-semibold text-[#89672f] hover:text-[#172638]">Ver todos os livros <ChevronRight size={16}/></a>
      </div>
      <div className="grid overflow-hidden rounded-3xl border border-[#e5dfd3] bg-white shadow-sm md:grid-cols-[.8fr_1.2fr]">
        <div className="relative flex min-h-[260px] items-center justify-center overflow-hidden bg-gradient-to-br from-[#102a43] via-[#173e5b] to-[#8b6939] p-8">
          <div className="absolute inset-5 border border-[#e8cc94]/40"/>
          <div className="relative max-w-[260px] text-center text-white"><BookOpen className="mx-auto mb-5 text-[#e8cc94]" size={32}/><p className="text-[10px] tracking-[.3em] text-[#e8cc94]">SANDRO CHEQUETTO</p><h3 className="mt-4 font-serif text-4xl">O Voo Invisível</h3><p className="mt-4 text-xs leading-5 text-white/75">Reflexões filosóficas para quem deseja voar por dentro</p></div>
        </div>
        <div className="flex flex-col justify-center p-6 sm:p-10"><span className="text-[10px] font-bold uppercase tracking-[.2em] text-[#a17b40]">Literatura · Português</span><h3 className="mt-3 font-serif text-3xl">O Voo Invisível</h3><p className="mt-4 max-w-xl text-sm leading-7 text-slate-600">Uma jornada de reflexão sobre sentido, coragem, liberdade e a capacidade de encontrar novos caminhos dentro de si. Uma obra para quem procura mais do que respostas prontas.</p><div className="mt-7"><a href={featured.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-3 rounded-full bg-[#102a43] px-5 text-xs font-bold text-white transition hover:bg-[#1b4564]">Conhecer o livro <ExternalLink size={14}/></a></div></div>
      </div>
    </section>

    <section id="catalogo" className="scroll-mt-6 bg-[#f0eee8] py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-8"><p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#a17b40]">Biblioteca completa</p><h2 className="mt-2 font-serif text-3xl sm:text-4xl">Explore o catálogo</h2><p className="mt-2 text-sm text-slate-500">Encontre sua próxima leitura por título, idioma ou assunto.</p></div>
        <div className="mb-6 flex flex-col gap-3 lg:flex-row">
          <label className="relative block flex-1"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={17}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por título, tema ou livraria..." className="h-12 w-full rounded-xl border border-[#ddd7cb] bg-white pl-11 pr-4 text-sm outline-none transition focus:border-[#b28b4c] focus:ring-2 focus:ring-[#d7b777]/20"/></label>
          <div className="flex rounded-xl border border-[#ddd7cb] bg-white p-1">
            {(["Todos", "Português", "English"] as const).map((item) => <button key={item} onClick={() => setLanguage(item)} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${language === item ? "bg-[#102a43] text-white" : "text-slate-600 hover:bg-slate-100"}`}>{item === "Todos" ? "Todos" : item}</button>)}
          </div>
        </div>
        <div className="mb-7 flex flex-wrap gap-2">{categories.map((item) => <button key={item} onClick={() => setCategory(item)} className={`rounded-full border px-3.5 py-2 text-[11px] font-semibold transition ${category === item ? "border-[#102a43] bg-[#102a43] text-white" : "border-[#d8d1c4] bg-white text-slate-600 hover:border-[#b28b4c]"}`}>{item}</button>)}</div>
        <div className="mb-4 flex items-center justify-between text-xs text-slate-500"><span>{visibleBooks.length} livro(s) encontrado(s)</span><span className="hidden items-center gap-1 sm:inline-flex"><Languages size={14}/> Português & English</span></div>
        {visibleBooks.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
          {visibleBooks.map((book) => <article key={book.title} className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e4ded2] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
            <a href={book.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${book.title} na livraria`} className="relative block overflow-hidden bg-[#e9e5dc]">
              <div className="relative aspect-[2/2.75] overflow-hidden bg-gradient-to-br from-[#132b42] to-[#8b6939]">
                <div className="absolute inset-3 flex flex-col items-center justify-between border border-[#e8cc94]/55 p-3 text-center text-white"><BookOpen size={18} className="mt-2 text-[#e8cc94]"/><div><p className="font-serif text-sm leading-tight sm:text-lg">{book.title}</p>{book.subtitle && <p className="mt-2 line-clamp-3 text-[8px] leading-3 text-white/75 sm:text-[10px]">{book.subtitle}</p>}</div><p className="text-[7px] tracking-[.2em] text-[#e8cc94]">SANDRO CHEQUETTO</p></div>
                {book.cover && <img src={book.cover} alt={`Capa de ${book.title}`} loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" onError={(event) => { event.currentTarget.style.display = "none"; }}/>}
              </div>
              <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-1 text-[9px] font-bold text-[#23384b] shadow">{book.language}</span>
            </a>
            <div className="flex flex-1 flex-col p-3 sm:p-4"><p className="mb-2 text-[9px] font-bold uppercase tracking-[.12em] text-[#a17b40]">{book.category}</p><h3 className="line-clamp-3 text-xs font-bold leading-5 text-[#1b2d40] sm:text-sm">{book.title}</h3>{book.subtitle && <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-500 sm:text-xs">{book.subtitle}</p>}<div className="mt-auto pt-4"><p className="mb-2 truncate text-[9px] text-slate-400">{book.store}</p><a href={book.url} target="_blank" rel="noopener noreferrer" className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-[#d8c49e] bg-[#fcf8ef] px-2 py-2.5 text-[10px] font-bold text-[#765a2c] transition hover:bg-[#f3e8d2] sm:text-xs">{book.verified ? "Ver na livraria" : "Localizar livro"} <ArrowUpRight size={12}/></a></div></div>
          </article>)}
        </div> : <div className="rounded-2xl border border-dashed border-[#cfc7b8] bg-white px-6 py-16 text-center text-sm text-slate-500">Nenhum livro encontrado. Tente outro termo ou filtro.</div>}
      </div>
    </section>

    <section className="bg-[#102a43] px-5 py-12 text-white sm:px-8 sm:py-16">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 md:flex-row md:items-center"><div><p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#e6c98f]">Siga descobrindo</p><h2 className="mt-2 font-serif text-3xl sm:text-4xl">Uma biblioteca em movimento.</h2><p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">Novos títulos e edições podem ser acrescentados ao catálogo conforme forem confirmados nas plataformas de publicação.</p></div><a href="https://clubedeautores.pt/livros/autores/59684229000135" target="_blank" rel="noopener noreferrer" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full border border-[#d7b777] px-6 text-xs font-bold text-[#e6c98f] transition hover:bg-white/10">Página do autor <ExternalLink size={14}/></a></div>
    </section>
    <footer className="bg-[#091a2a] px-5 py-7 text-center text-[10px] tracking-wide text-slate-400">© {new Date().getFullYear()} Sandro Chequetto · Biblioteca Digital · <a href="https://www.chequetto.online/" className="text-[#e6c98f] hover:underline">Chequetto Online</a></footer>
  </main>;
}
