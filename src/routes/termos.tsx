import { createFileRoute } from "@tanstack/react-router";
import { StandardInfoPage } from "@/components/StandardInfoPage";
export const Route = createFileRoute("/termos")({
  head: () => ({ meta: [
    { title: "Termos de Uso — Chequetto AI" },
    { name: "description", content: "Consulte as condições gerais de uso da plataforma Chequetto AI, seus recursos, planos e responsabilidades." },
    { property: "og:title", content: "Termos de Uso — Chequetto" },
    { property: "og:description", content: "Condições gerais para utilizar os serviços Chequetto." },
    { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
  ] }),
  component: () => <StandardInfoPage title="Termos de Uso"><p>Ao utilizar a Chequetto, você concorda em utilizar a plataforma de forma lícita, respeitosa e conforme os recursos disponíveis em sua modalidade de acesso.</p><p>As respostas geradas por inteligência artificial podem conter imprecisões. Revise informações importantes e não utilize a plataforma como substituta de orientação profissional, médica, jurídica ou financeira.</p><p>Os recursos, limites, preços e condições de cada plano são apresentados nas páginas correspondentes e podem depender de integrações e disponibilidade técnica. Recursos pagos são liberados após confirmação válida da contratação.</p><p>A Chequetto pode realizar manutenção, atualizar funcionalidades e adotar medidas de segurança para proteger o serviço e seus usuários.</p></StandardInfoPage>,
});
