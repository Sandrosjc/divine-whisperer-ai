import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/receitas/ebook")({
  head: () => ({ meta: [
    { title: "E-book Cozinha Inteligente — Chequetto Receitas" },
    { name: "description", content: "Guia prático de receitas, planejamento, economia e gestão da cozinha." },
  ] }),
  component: RecipesEbook,
});

function RecipesEbook() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session || session.session.user.is_anonymous) { if (alive) setAllowed(false); return; }
      const { data } = await supabase.from("profiles").select("plan").eq("id", session.session.user.id).maybeSingle();
      if (alive) setAllowed(data?.plan === "recipes_plus");
    })();
    return () => { alive = false; };
  }, []);
  if (allowed === null) return <main className="min-h-screen bg-[#0b1018] p-8 text-white">Carregando seu e-book...</main>;
  if (!allowed) return <main className="min-h-screen bg-[#0b1018] px-5 py-16 text-center text-white"><h1 className="text-3xl font-bold">E-book exclusivo Chequetto Receitas</h1><p className="mx-auto mt-4 max-w-xl text-slate-300">Este material faz parte da assinatura Chequetto Receitas.</p><a href="/receitas#assinar" className="mt-6 inline-block rounded-lg bg-[#d4af37] px-6 py-3 font-bold text-black">Conhecer a assinatura</a></main>;
  const chapters = [
    { title: "1. Planejamento inteligente da cozinha", text: "Planeje as refeições da semana antes de comprar. Confira despensa e geladeira, defina preparos que compartilham ingredientes e organize uma lista por setor do mercado." },
    { title: "2. Economia sem perder qualidade", text: "Compare preço por quilo ou litro, acompanhe desperdícios, planeje porções e priorize ingredientes da estação. A economia depende dos preços e hábitos reais de cada casa." },
    { title: "3. Receitas que aproveitam o que você tem", text: "Faça um inventário simples dos ingredientes disponíveis. Separe itens perecíveis para usar primeiro e peça à Chequetto substituições compatíveis com a receita." },
    { title: "4. Cardápios e produção", text: "Monte cardápios equilibrados conforme preferências, orçamento e tempo. Agrupe tarefas de pré-preparo e identifique o que pode ser preparado com antecedência e armazenado com segurança." },
    { title: "5. Estoque de restaurante e pequeno negócio", text: "Registre entradas, saídas, validade, unidade de compra e custo. Defina estoque mínimo com base no consumo e faça conferência física periódica para reduzir perdas." },
    { title: "6. Custos e preço de venda", text: "Some ingredientes, rendimento, embalagem e demais custos variáveis. Divida pelo número de porções e inclua despesas operacionais antes de definir preço e margem." },
    { title: "7. Rotina de higiene e segurança", text: "Mantenha superfícies limpas, separe alimentos crus e prontos, respeite temperaturas seguras e siga as orientações sanitárias locais aplicáveis ao seu negócio." },
    { title: "8. Checklist para começar hoje", text: "Confira geladeira e despensa; escolha as refeições; monte a lista de compras; registre custos; organize o estoque; acompanhe o que foi consumido; revise o desperdício ao fim da semana." },
  ];
  return <main className="min-h-screen bg-[#0b1018] px-5 py-10 text-white"><article className="mx-auto max-w-3xl"><a href="/receitas" className="text-sm text-[#f7d978]">← Chequetto Receitas</a><p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-[#f7d978]">Material exclusivo da assinatura</p><h1 className="mt-3 text-4xl font-bold">Cozinha Inteligente</h1><p className="mt-3 text-slate-300">Guia prático Chequetto para organizar a casa, economizar, cozinhar melhor e administrar pequenos negócios de alimentação.</p><div className="mt-8 space-y-6">{chapters.map((chapter) => <section key={chapter.title} className="border-t border-white/10 pt-5"><h2 className="text-xl font-semibold text-[#f7d978]">{chapter.title}</h2><p className="mt-2 leading-7 text-slate-200">{chapter.text}</p></section>)}</div><p className="mt-10 border-t border-white/10 pt-5 text-xs text-slate-500">Material educativo. Adapte orientações de gestão, higiene e segurança às regras e necessidades do seu negócio.</p></article></main>;
}
