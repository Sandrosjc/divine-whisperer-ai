import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { poolComplete } from "@/lib/provider-pool.server";

const Body = z.object({
  idioma: z.enum(["pt", "en", "both"]).default("both"),
  canal: z.enum(["recipes", "birds", "garden"]),
  titulo_tiktok: z.string().trim().transform(v => v.slice(0, 300)).optional().default(""),
  titulo_video: z.string().trim().transform(v => v.slice(0, 300)).optional().default(""),
  titulo_receita: z.string().trim().transform(v => v.slice(0, 200)).optional().default(""),
  atos: z.array(z.object({
    titulo: z.string().trim().transform(v => v.slice(0, 300)).optional().default(""),
    tempo: z.string().trim().transform(v => v.slice(0, 100)).optional().default(""),
    narracao: z.string().trim().transform(v => v.slice(0, 5000)).optional().default(""),
    visual: z.string().trim().transform(v => v.slice(0, 2000)).optional().default(""),
  })).max(12).optional().default([]),
  duracao: z.number().finite().min(0).max(86400).optional().default(0),
  transcricao: z.string().trim().transform(v => v.slice(0, 20000)).optional().default(""),
}).refine((value) =>
  Boolean(value.titulo_tiktok || value.titulo_video || value.titulo_receita || value.atos.length || value.transcricao),
  { message: "Informe um título, roteiro ou transcrição para gerar o pacote." },
);

const PackSchema = z.object({
  titulo: z.string().trim().min(1).max(70),
  descricao: z.string().trim().min(1).max(8000),
  hashtags: z.array(z.string().trim().regex(/^#[\p{L}\p{N}_]+$/u)).min(3).max(8),
  tags: z.array(z.string().trim().min(1).max(100)).min(1).max(15),
  thumb_texto: z.string().trim().min(2).max(60),
  thumb_destaque: z.string().trim().min(1).max(24),
}).superRefine((pack, context) => {
  const totalTags = pack.tags.join(", ").length;
  if (totalTags >= 500) context.addIssue({ code: "custom", message: "As tags ultrapassam 500 caracteres.", path: ["tags"] });
  const words = pack.thumb_texto.toLocaleLowerCase().split(/\s+/);
  if (words.length < 2 || words.length > 4) context.addIssue({ code: "custom", message: "O texto da thumbnail deve ter até quatro palavras.", path: ["thumb_texto"] });
  if (!words.includes(pack.thumb_destaque.toLocaleLowerCase())) {
    context.addIssue({ code: "custom", message: "A palavra destacada deve estar no texto da thumbnail.", path: ["thumb_destaque"] });
  }
});

function parseJson(raw: string): unknown {
  const cleaned = raw.replace(/^\uFEFF/, "").replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("A IA não retornou um JSON válido.");
  return JSON.parse(cleaned.slice(start, end + 1));
}

function fail(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export const Route = createFileRoute("/api/videos/seo")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return fail(400, parsed.error.issues[0]?.message || "Dados inválidos para o pacote YouTube.");
        const input = parsed.data;
        const channelNames = {
          recipes: "culinária e receitas",
          birds: "pássaros, aves e natureza",
          garden: "horta, cultivo e jardinagem",
        } as const;
        const source = [
          input.titulo_tiktok ? "Título extraído do TikTok: " + input.titulo_tiktok : "",
          input.titulo_video ? "Título/assunto informado do vídeo: " + input.titulo_video : "",
          input.titulo_receita ? "Título da receita: " + input.titulo_receita : "",
          input.atos.length ? "Roteiro/atos:\n" + input.atos.map((act, index) =>
            [`Ato ${index + 1}: ${act.titulo}`, act.tempo, act.narracao, act.visual].filter(Boolean).join("\n")
          ).join("\n\n") : "",
          input.transcricao ? "Transcrição do áudio:\n" + input.transcricao : "",
          input.duracao > 0 ? "Duração do vídeo renderizado: " + Math.round(input.duracao) + " segundos." : "",
        ].filter(Boolean).join("\n\n");
        const languages = input.idioma === "both" ? ["pt", "en"] : [input.idioma];
        const prompt = [
          "Crie um pacote de SEO para YouTube usando SOMENTE os fatos e assuntos explicitamente presentes no material de origem abaixo.",
          "Canal: " + channelNames[input.canal] + ".",
          "Idiomas solicitados: " + languages.join(" e ") + ".",
          "Não invente ingredientes, espécies, locais, resultados, benefícios, quantidades, técnicas, etapas ou acontecimentos. Se uma informação não estiver na fonte, não a afirme.",
          "Retorne APENAS JSON válido, sem markdown, com esta estrutura: " + JSON.stringify(Object.fromEntries(languages.map((lang) => [lang, {
            titulo: "até 70 caracteres",
            descricao: "3 a 5 parágrafos curtos",
            hashtags: ["#exemplo", "#exemplo2", "#exemplo3"],
            tags: ["tag 1", "tag 2"],
            thumb_texto: "2 a 4 palavras",
            thumb_destaque: "uma palavra de thumb_texto",
          }]))),
          "REGRAS PARA CADA IDIOMA:",
          "- titulo: até 70 caracteres; palavra-chave principal logo no começo; atraente, natural e sem caixa alta exagerada.",
          "- descricao: as duas primeiras linhas devem ter gancho e palavra-chave; depois 3 a 5 parágrafos curtos explicando somente o conteúdo conhecido; inclua chamada natural para inscrição no canal e o endereço https://www.chequetto.online; termine com 3 a 8 hashtags relevantes.",
          "- hashtags: de 3 a 8 hashtags específicas e relevantes, sem espaços.",
          "- tags: no máximo 15 tags, com a soma dos caracteres separadas por vírgula abaixo de 500.",
          "- thumb_texto: de 2 a 4 palavras curtas e fortes sobre o assunto, sem repetir o título inteiro.",
          "- thumb_destaque: exatamente uma das palavras usadas em thumb_texto.",
          "- pt: português brasileiro natural.",
          "- en: inglês nativo para audiência internacional; escreva originalmente em inglês, nunca traduza literalmente o texto em português.",
          "Não adicione chamadas que prometam algo que o vídeo não mostra. Não cite duração na descrição, a menos que isso seja editorialmente útil. Não inclua URLs externas além do site Chequetto.",
          "MATERIAL DE ORIGEM:\n" + source,
        ].join("\n");
        try {
          const completion = await poolComplete([
            { role: "system", content: "Você é especialista em SEO editorial para YouTube. Seja preciso, não alucine e responda somente JSON válido." },
            { role: "user", content: prompt },
          ], 3000, 14000);
          if (!completion?.text) return fail(503, "O pool de IA não está disponível no momento. Tente novamente em instantes.");
          let raw: unknown;
          try { raw = parseJson(completion.text); }
          catch { return fail(502, "A IA retornou uma resposta incompleta ou inválida. Gere o pacote novamente."); }
          if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail(502, "A IA não retornou os idiomas no formato esperado.");
          const result: Record<string, z.infer<typeof PackSchema>> = {};
          for (const language of languages) {
            const validated = PackSchema.safeParse((raw as Record<string, unknown>)[language]);
            if (!validated.success) return fail(502, `A resposta de SEO em ${language === "pt" ? "português" : "inglês"} não passou na validação. Tente gerar novamente.`);
            const pack = validated.data;
            const uniqueHashtags = [...new Set(pack.hashtags)];
            const uniqueTags = [...new Set(pack.tags.map((tag) => tag.trim()).filter(Boolean))];
            if (uniqueHashtags.length < 3 || uniqueTags.join(",").length >= 500) return fail(502, "A IA retornou hashtags ou tags fora dos limites permitidos.");
            const description = pack.descricao.trim().replace(/(?:\s+#[\p{L}\p{N}_]+)+\s*$/u, "").trim();
            const descriptionWithHashtags = description + "\n\n" + uniqueHashtags.join(" ");
            result[language] = { ...pack, descricao: descriptionWithHashtags, hashtags: uniqueHashtags, tags: uniqueTags };
          }
          return Response.json({ ...result, provider: completion.provider }, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("[videos/seo] Falha ao gerar pacote YouTube:", error);
          return fail(502, error instanceof Error ? error.message : "Não foi possível gerar o pacote YouTube.");
        }
      },
    },
  },
});
