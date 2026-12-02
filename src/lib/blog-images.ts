export interface BlogImage {
  id: string;
  filename: string;
  path: string;
  alt: string;
  title: string;
}

export const BLOG_IMAGES: Record<string, BlogImage> = {
  "oficial": {
    id: "oficial",
    filename: "sandro-chequetto-ai.jpg",
    path: "/images/sandro-chequetto-ai.jpg",
    title: "Apresentação Oficial",
    alt: "Sandro Chequetto apresenta a plataforma Chequetto AI"
  },
  "copacabana": {
    id: "copacabana",
    filename: "sandro-copacabana.webp",
    path: "/images/sandro-copacabana.webp",
    title: "Copacabana",
    alt: "Sandro Chequetto em Copacabana, Rio de Janeiro"
  },
  "mirante-rio": {
    id: "mirante-rio",
    filename: "sandro-mirante-rio.webp",
    path: "/images/sandro-mirante-rio.webp",
    title: "Mirante do Rio",
    alt: "Sandro Chequetto e Chequetto AI no Mirante do Rio"
  },
  "pao-de-acucar": {
    id: "pao-de-acucar",
    filename: "sandro-pao-de-acucar.webp",
    path: "/images/sandro-pao-de-acucar.webp",
    title: "Pão de Açúcar",
    alt: "Sandro Chequetto no Pão de Açúcar, Rio de Janeiro"
  },
  "por-do-sol": {
    id: "por-do-sol",
    filename: "sandro-por-do-sol.webp",
    path: "/images/sandro-por-do-sol.webp",
    title: "Pôr do Sol",
    alt: "Sandro Chequetto ao Pôr do Sol com Chequetto AI"
  },
  "montanhas": {
    id: "montanhas",
    filename: "sandro-montanhas.webp",
    path: "/images/sandro-montanhas.webp",
    title: "Montanhas",
    alt: "Sandro Chequetto - Aventura nas montanhas em cinco momentos"
  }
};
