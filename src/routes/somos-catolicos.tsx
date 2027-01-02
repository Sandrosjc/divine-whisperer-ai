import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Heart, Send, BookOpen, Cross, Sparkles, LoaderCircle } from "lucide-react";

export const Route = createFileRoute("/somos-catolicos")({
  head: () => ({
    meta: [
      { title: "Somos Católicos — Fé, Bíblia e oração" },
      { name: "description", content: "Um espaço de fé católica para conhecer a Bíblia, compreender a Igreja, rezar e conversar." },
      { name: "robots", content: "index, follow" },
    ],
  }),
  component: CatolicoPage,
});

function CatolicoPage() {
  const [message, setMessage] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function ask(question = message) {
    const clean = question.trim();
    if (!clean || busy) return;
    setBusy(true); setError(""); setAnswer("");
    try {
      const response = await fetch("/api/catolico", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: clean }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Não foi possível obter uma resposta agora.");
      setAnswer(data.answer || "Não consegui preparar uma resposta. Tente novamente.");
      setMessage("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha de conexão. Tente novamente.");
    } finally { setBusy(false); }
  }

  const suggestions = ["O que é a Eucaristia?", "Explique o Evangelho de hoje", "Como rezar o terço?", "O que ensina o Catecismo sobre a fé?"];

  return (
    <main className="min-h-screen bg-[#f8f5ee] text-[#28251f]">
      <header className="border-b border-[#e7dfd0] bg-[#fffdf8]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <a href="/" className="text-sm font-semibold text-[#75654a]">CHEQUETTO</a>
          <span className="text-xs tracking-[.2em] text-[#89734f]">FÉ • ORAÇÃO • CONHECIMENTO</span>
        </div>
      </header>
      <section className="relative overflow-hidden bg-gradient-to-br from-[#273c35] via-[#304b40] to-[#182c28] px-5 py-14 text-center text-white">
        <div className="mx-auto max-w-3xl">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#d7c59c]/60 bg-white/10"><Cross className="h-8 w-8 text-[#e8d6ad]" /></div>
          <p className="mb-3 text-xs font-semibold tracking-[.28em] text-[#e8d6ad]">UM ESPAÇO DE FÉ E ACOLHIMENTO</p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Somos Católicos</h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-[#e8e8df]">Bíblia, ensinamentos da Igreja, oração e uma conversa acolhedora para caminhar na fé.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 text-sm text-[#f3ead8]">
            <span className="rounded-full border border-white/20 px-4 py-2">Sagrada Escritura</span><span className="rounded-full border border-white/20 px-4 py-2">Catecismo</span><span className="rounded-full border border-white/20 px-4 py-2">Orações</span>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-5xl gap-8 px-5 py-10 lg:grid-cols-[.8fr_1.2fr]">
        <aside>
          <h2 className="mb-4 text-xl font-semibold">Explore sua fé</h2>
          <div className="grid gap-3">
            {[
              [BookOpen, "Bíblia e Evangelho", "Entenda passagens e mensagens bíblicas."],
              [Heart, "Orações", "Encontre orações e formas de rezar."],
              [Cross, "Doutrina católica", "Conheça os sacramentos e os ensinamentos da Igreja."],
              [Sparkles, "Vida cristã", "Reflexões sobre fé, esperança e caridade."],
            ].map(([Icon, title, desc]: any) => <div key={title} className="rounded-2xl border border-[#e8dfcf] bg-white p-4"><div className="flex items-center gap-3"><Icon className="h-5 w-5 text-[#8b7046]" /><h3 className="font-semibold">{title}</h3></div><p className="mt-2 text-sm leading-6 text-[#6f6a60]">{desc}</p></div>)}
          </div>
          <p className="mt-5 text-xs leading-5 text-[#777166]">As respostas são produzidas por inteligência artificial e devem ser conferidas nas fontes oficiais da Igreja. A ferramenta não substitui um sacerdote ou acompanhamento pastoral.</p>
        </aside>
        <section className="rounded-3xl border border-[#e8dfcf] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center gap-3"><div className="rounded-xl bg-[#edf1e9] p-3 text-[#47614e]"><Sparkles className="h-5 w-5" /></div><div><h2 className="text-xl font-semibold">Converse sobre a fé</h2><p className="text-sm text-[#777166]">Faça sua pergunta em português.</p></div></div>
          <div className="mb-5 flex flex-wrap gap-2">{suggestions.map(s => <button key={s} type="button" onClick={() => { setMessage(s); void ask(s); }} disabled={busy} className="rounded-full border border-[#e6dece] px-3 py-2 text-left text-xs text-[#625943] transition hover:bg-[#f8f5ee] disabled:opacity-50">{s}</button>)}</div>
          <form onSubmit={e => { e.preventDefault(); void ask(); }} className="flex gap-2">
            <input value={message} onChange={e => setMessage(e.target.value)} maxLength={4000} placeholder="Escreva sua pergunta..." className="min-w-0 flex-1 rounded-xl border border-[#ddd5c7] bg-[#fffdf9] px-4 py-3 text-sm outline-none focus:border-[#8b7046]" />
            <button disabled={busy || !message.trim()} className="flex items-center justify-center rounded-xl bg-[#304b40] px-4 text-white disabled:opacity-50" aria-label="Enviar pergunta">{busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}</button>
          </form>
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {answer && <article className="mt-6 whitespace-pre-wrap rounded-2xl bg-[#f8f5ee] p-5 text-sm leading-7">{answer}</article>}
          {busy && <p className="mt-4 text-sm text-[#777166]">Preparando uma resposta...</p>}
        </section>
      </section>
      <footer className="border-t border-[#e7dfd0] px-5 py-6 text-center text-xs text-[#817969]">Somos Católicos · Um espaço de fé, respeito e acolhimento.</footer>
    </main>
  );
}
