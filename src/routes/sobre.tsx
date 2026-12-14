import { createFileRoute } from "@tanstack/react-router";
import { StandardInfoPage } from "@/components/StandardInfoPage";
export const Route = createFileRoute("/sobre")({
  head: () => ({ meta: [
    { title: "Sobre a Chequetto AI — Inteligência Artificial Brasileira" },
    { name: "description", content: "Conheça a Chequetto, uma plataforma brasileira de inteligência artificial criada para aproximar tecnologia, conhecimento e ajuda prática." },
    { property: "og:title", content: "Sobre a Chequetto AI" },
    { property: "og:description", content: "Conheça a proposta e a história da Chequetto." },
    { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
  ] }),
  component: () => <StandardInfoPage title="Sobre a Chequetto"><p>A Chequetto é uma plataforma brasileira de inteligência artificial criada para tornar o conhecimento e a tecnologia mais acessíveis.</p><p>O projeto foi idealizado por Sandro Chequetto, escritor de Cachoeiro de Itapemirim, Espírito Santo. A proposta é oferecer uma experiência acolhedora, clara e útil para pessoas, estudantes, profissionais, famílias e empresas.</p></StandardInfoPage>,
});
