import { createFileRoute, Link } from "@tanstack/react-router";
import { StandardInfoPage } from "@/components/StandardInfoPage";
const LINKS = [
  ["Página principal", "/"], ["Como funciona / FAQ", "/faq"], ["Planos", "/plans"],
  ["Concursos e Bancas", "/concursos"],
  ["Banca CEBRASPE", "/concursos/bancas/cebraspe"],
  ["Banca FGV", "/concursos/bancas/fgv"],
  ["Banca FCC", "/concursos/bancas/fcc"],
  ["Banca VUNESP", "/concursos/bancas/vunesp"],
  ["Banca CESGRANRIO", "/concursos/bancas/cesgranrio"],
  ["Banca AOCP", "/concursos/bancas/aocp"],
  ["Banca IBFC", "/concursos/bancas/ibfc"],
  ["Banca QUADRIX", "/concursos/bancas/quadrix"],
  ["Banca CONSULPLAN", "/concursos/bancas/consulplan"],
  ["Banca IDECAN", "/concursos/bancas/idecan"],
  ["ENEM 2022–2025", "/enem"], ["Redação ENEM C1–C5", "/enem/redacao"],
  ["ENEM 2022", "/enem/2022"], ["ENEM 2023", "/enem/2023"], ["ENEM 2024", "/enem/2024"], ["ENEM 2025", "/enem/2025"],
  ["Plano Grátis", "/planos/gratis"], ["Plano Social", "/planos/social"], ["Plano Estudante", "/planos/estudante"],
  ["Plano Família", "/planos/familia"], ["Casa Inteligente", "/planos/casa-inteligente"], ["Profissões", "/planos/profissoes"],
  ["Empresa", "/planos/empresa"], ["Culinário", "/planos/culinario"], ["Medicina Pro", "/medicina"],
  ["Receitas", "/receitas"], ["Vídeos", "/videos"], ["Blog", "/blog"], ["Jornal", "/jornal/brasil"],
  ["Sobre", "/sobre"], ["Privacidade", "/privacidade"], ["Termos", "/termos"], ["Contato", "/contato"],
];
export const Route = createFileRoute("/mapa-do-site")({
  head: () => ({ meta: [
    { title: "Mapa do Site — Chequetto AI" },
    { name: "description", content: "Encontre as principais páginas, planos, conteúdos e serviços públicos da Chequetto AI." },
    { property: "og:title", content: "Mapa do Site — Chequetto" },
    { property: "og:description", content: "Acesse as páginas públicas da Chequetto." },
    { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
  ] }),
  component: () => <StandardInfoPage title="Mapa do site"><ul className="grid gap-2 sm:grid-cols-2">{LINKS.map(([label, href]) => <li key={href}><Link className="text-foreground underline underline-offset-4" to={href as never}>{label}</Link></li>)}</ul></StandardInfoPage>,
});
