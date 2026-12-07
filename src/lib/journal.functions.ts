import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { selectRows } from "@/server/supabase-rest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppDatabase } from "@/lib/app-database";

export type JournalArticle = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  content: string;
  analysis: string;
  source_name: string;
  image_url: string | null;
  edition_date: string;
  views_count: number;
  created_at: string;
};

const columns = "id,slug,title,subtitle,content,analysis,source_name,image_url,edition_date,views_count,created_at";

export const readJournalArticles = createServerFn({ method: "GET" }).handler(async () => {
  return selectRows<JournalArticle[]>(`journal_articles?select=${columns}&published_at=not.is.null&order=edition_date.desc,created_at.desc&limit=30`);
});

export const readJournalArticle = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ slug: z.string().trim().min(1).max(180) }).parse(data))
  .handler(async ({ data }) => {
    const rows = await selectRows<JournalArticle[]>(
      `journal_articles?select=${columns}&slug=eq.${encodeURIComponent(data.slug)}&published_at=not.is.null&limit=1`,
    );
    const article = rows[0] ?? null;
    if (article) {
      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const admin = supabaseAdmin as SupabaseClient<AppDatabase>;
        await admin.rpc("track_journal_article_view", { article_slug: article.slug });
      }
      catch (error) { console.warn("[journal] view counter unavailable", error instanceof Error ? error.message : error); }
    }
    return article;
  });
