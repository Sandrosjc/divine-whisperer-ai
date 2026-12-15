import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const Body = z.object({
  prompt: z.string().trim().min(4).max(1800),
  style: z.string().trim().max(160).default("Foto Hiper-Realista"),
  width: z.number().int().refine(value => [768, 1024, 1344].includes(value)),
  height: z.number().int().refine(value => [768, 1024, 1344].includes(value)),
  referenceImage: z.string().max(4_300_000).optional(),
  variation: z.boolean().optional().default(false),
});

export const Route = createFileRoute("/api/public/imagens/gerar")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "Descrição ou formato de imagem inválido." }, { status: 400 });
        const input = parsed.data;
        if (input.referenceImage && !input.referenceImage.startsWith("data:image/")) {
          return Response.json({ error: "A imagem de referência não é válida." }, { status: 400 });
        }
        const prompt = [
          input.prompt,
          "Visual style: " + input.style + ".",
          "Create a polished, original, high-quality image. No watermark, no captions, no unwanted text.",
          input.variation ? "Create a fresh alternative interpretation, changing composition and visual details while preserving the core subject." : "",
        ].filter(Boolean).join(" ");
        const seed = Math.floor(Math.random() * 2_000_000_000);
        const endpoint = (model: string) => {
          const url = new URL("https://image.pollinations.ai/prompt/" + encodeURIComponent(prompt));
          url.searchParams.set("width", String(input.width));
          url.searchParams.set("height", String(input.height));
          url.searchParams.set("model", model);
          url.searchParams.set("nologo", "true");
          url.searchParams.set("seed", String(seed));
          if (input.referenceImage) url.searchParams.set("image", input.referenceImage);
          return url;
        };
        let lastError = "O serviço de imagens está temporariamente indisponível.";
        for (const model of ["flux", "turbo"]) {
          try {
            const upstream = await fetch(endpoint(model), {
              headers: { Accept: "image/png,image/jpeg,image/*" },
              signal: AbortSignal.timeout(120_000),
            });
            if (!upstream.ok) {
              lastError = "O provedor de imagens respondeu HTTP " + upstream.status + ".";
              continue;
            }
            const contentType = upstream.headers.get("content-type") || "image/jpeg";
            if (!contentType.startsWith("image/")) {
              lastError = "O provedor não retornou um arquivo de imagem.";
              continue;
            }
            return new Response(upstream.body, {
              headers: {
                "Content-Type": contentType,
                "Cache-Control": "no-store",
                "X-Image-Source": endpoint(model).toString(),
                "X-Content-Type-Options": "nosniff",
              },
            });
          } catch (error) {
            lastError = error instanceof Error && error.name === "TimeoutError"
              ? "A geração demorou mais que o esperado. Tente novamente."
              : "Não foi possível conectar ao serviço de imagens.";
          }
        }
        return Response.json({ error: lastError }, { status: 502, headers: { "Cache-Control": "no-store" } });
      },
    },
  },
});
