import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type Ebook = { title: string; subtitle: string; chapters: { title: string; text: string }[] };

export const Route = createFileRoute("/ebook-receitas")({
  head: () => ({ meta: [
    { title: "E-book Cozinha Inteligente — Chequetto Receitas" },
    { name: "description", content: "Guia prático de receitas, planejamento, economia e gestão da cozinha." },
  ] }),
  component: RecipesEbook,
});

function RecipesEbook() {
  const [ebook, setEbook] = useState<Ebook | null>(null);
  const [status, setStatus] = useState<"loading" | "locked" | "error" | "ready">("loading");
  useEffect(() => {
    let alive = true;
    void (async () => {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session || session.session.user.is_anonymous) { if (alive) setStatus("locked"); return; }
      try {
        const response = await fetch("/api/receitas/ebook", {
          headers: { Authorization: `Bearer ${session.session.access_token}` },
          cache: "no-store",
        });
        if (response.status === 401 || response.status === 403) { if (alive) setStatus("locked"); return; }
        if (!response.ok) throw new Error("ebook_unavailable");
        const data = await response.json() as Ebook;
        if (alive) { setEbook(data); setStatus("ready"); }
      } catch {
        if (alive) setStatus("error");
      }
    })();
    return () => { alive = false; };
  }, []);
  if (status === "loading") return <main className="min-h-screen bg-[#0b1018] p-8 text-white">Carregando seu e-book...</main>;
  if (status === "locked") return <main className="min-h-screen bg-[#0b1018] px-5 py-16 text-center text-white"><h1 className="text-3xl font-bold">E-book exclusivo Chequetto Receitas</h1><p className="mx-auto mt-4 max-w-xl text-slate-300">Este material faz parte da assinatura Chequetto Receitas. Entre com sua conta ou conheça a assinatura para liberar o conteúdo.</p><a href="/receitas#assinar" className="mt-6 inline-block rounded-lg bg-[#d4af37] px-6 py-3 font-bold text-black">Conhecer a assinatura</a></main>;
  if (status === "error" || !ebook) return <main className="min-h-screen bg-[#0b1018] px-5 py-16 text-center text-white"><h1 className="text-2xl font-bold">Não foi possível abrir o e-book.</h1><a href="/receitas" className="mt-5 inline-block text-[#f7d978] underline">Voltar para Receitas</a></main>;
  return <main className="min-h-screen bg-[#0b1018] px-5 py-10 text-white"><article className="mx-auto max-w-3xl"><a href="/receitas" className="text-sm text-[#f7d978]">← Chequetto Receitas</a><p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-[#f7d978]">Material exclusivo da assinatura</p><h1 className="mt-3 text-4xl font-bold">{ebook.title}</h1><p className="mt-3 text-slate-300">{ebook.subtitle}</p><div className="mt-8 space-y-6">{ebook.chapters.map((chapter) => <section key={chapter.title} className="border-t border-white/10 pt-5"><h2 className="text-xl font-semibold text-[#f7d978]">{chapter.title}</h2><p className="mt-2 leading-7 text-slate-200">{chapter.text}</p></section>)}</div><p className="mt-10 border-t border-white/10 pt-5 text-xs text-slate-500">Material educativo. Adapte orientações de gestão, higiene e segurança às regras e necessidades do seu negócio.</p></article></main>;
}
