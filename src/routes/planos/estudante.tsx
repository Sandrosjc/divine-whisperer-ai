import { createFileRoute } from "@tanstack/react-router";
import { FirstContact } from "@/components/FirstContact";

export const Route = createFileRoute("/planos/estudante")({
  head: () => ({
    meta: [
      { title: "IA para Estudantes e Cursos Profissionalizantes — Tutora Inteligente | Chequetto" },
      { name: "description", content: "Sua tutora pessoal de IA para entender matérias difíceis, criar simulados, resumos e guiar seus estudos em cursos profissionalizantes e faculdade." },
      { name: "keywords", content: "IA para estudantes, inteligência artificial para estudos, cursos com IA profissionalizante, tutora de IA, simulados com IA, resumos para provas, faculdade, concursos" },
      { property: "og:title", content: "IA para Estudantes e Cursos — Chequetto" },
      { property: "og:description", content: "Converse com a Chequetto AI e conheça a experiência completa da plataforma." },
      { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
      { property: "og:description", content: "Aprenda mais rápido com uma tutora de IA paciente, didática e acessível." },
      { property: "og:url", content: "https://www.chequetto.online/planos/estudante" },
    ],
    links: [{ rel: "canonical", href: "https://www.chequetto.online/planos/estudante" }],
  }),
  component: () => <FirstContact />,
});
