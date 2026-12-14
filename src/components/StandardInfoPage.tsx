import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

const FOOTER_LINKS = [
  ["Sobre", "/sobre"], ["Como funciona", "/faq"], ["Planos", "/plans"],
  ["Medicina Pro", "/medicina"], ["Receitas", "/receitas"], ["Blog", "/blog"],
  ["Perguntas frequentes", "/faq"], ["Privacidade", "/privacidade"],
  ["Termos", "/termos"], ["Contato", "/contato"], ["Mapa do site", "/mapa-do-site"],
] as const;

export function StandardInfoPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-[calc(100dvh-64px)] w-full max-w-4xl flex-col px-5 py-10 sm:px-8">
      <div className="flex-1">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">{title}</h1>
        <div className="mt-6 space-y-4 text-sm leading-7 text-muted-foreground">{children}</div>
      </div>
      <footer className="mt-12 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
        {FOOTER_LINKS.map(([label, href]) => <Link key={label} to={href as never} className="hover:text-foreground hover:underline">{label}</Link>)}
      </footer>
    </main>
  );
}
