import { createFileRoute } from "@tanstack/react-router";
import { authUser } from "@/server/supabase-rest";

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

export const Route = createFileRoute("/api/receitas/ebook")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
        if (!token) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
        const user = await authUser(token);
        if (!user || user.is_anonymous) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: profile, error } = await supabaseAdmin.from("profiles").select("plan").eq("id", user.id).maybeSingle();
        if (error || profile?.plan !== "recipes_plus") return new Response(JSON.stringify({ error: "subscription_required" }), { status: 403, headers: { "Content-Type": "application/json" } });
        return new Response(JSON.stringify({
          title: "Cozinha Inteligente",
          subtitle: "Guia prático Chequetto para organizar a casa, economizar, cozinhar melhor e administrar pequenos negócios de alimentação.",
          chapters,
        }), { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } });
      },
    },
  },
});
