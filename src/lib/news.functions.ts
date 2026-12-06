import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Public, read-only RPC: secrets and the provider pool stay inside the handler.
export const readEditorialNews = createServerFn({ method: "GET" })
  .inputValidator(z.object({ lang: z.enum(["en", "pt", "es", "fr", "de", "it"]), category: z.enum(["top", "todas", "regional", "mundo", "economia", "tech"]) }))
  .handler(async ({ data }) => {
    const { getEditorialNews } = await import("./news.server");
    return getEditorialNews(data);
  });
