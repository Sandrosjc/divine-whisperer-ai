import { createFileRoute, redirect } from "@tanstack/react-router";

const EDITION_PATHS = {
  pt: "/jornal/brasil",
  en: "/news/usa",
  es: "/noticias/espana",
  fr: "/actualites/france",
  de: "/nachrichten/deutschland",
  it: "/notizie/italia",
} as const;

export const Route = createFileRoute("/noticias/")({
  validateSearch: (search: Record<string, unknown>): { lang: string } => ({
    lang: typeof search["lang"] === "string" ? search["lang"] : "pt",
  }),
  beforeLoad: ({ search }) => {
    const target = search.lang in EDITION_PATHS
      ? EDITION_PATHS[search.lang as keyof typeof EDITION_PATHS]
      : EDITION_PATHS.pt;
    throw redirect({ to: target });
  },
});
