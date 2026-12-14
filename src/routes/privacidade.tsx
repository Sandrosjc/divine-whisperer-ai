import { createFileRoute } from "@tanstack/react-router";
import { StandardInfoPage } from "@/components/StandardInfoPage";
export const Route = createFileRoute("/privacidade")({
  head: () => ({ meta: [
    { title: "Política de Privacidade — Chequetto AI" },
    { name: "description", content: "Saiba como a Chequetto trata informações de conta, conversas e dados técnicos para operar e proteger a plataforma." },
    { property: "og:title", content: "Política de Privacidade — Chequetto" },
    { property: "og:description", content: "Informações sobre coleta, uso, proteção e direitos relacionados aos seus dados." },
    { property: "og:image", content: "https://www.chequetto.online/images/chequetto-home.jpeg" },
  ] }),
  component: () => <StandardInfoPage title="Política de Privacidade"><p>A Chequetto utiliza os dados necessários para oferecer autenticação, atendimento, histórico de conversas, suporte e segurança da plataforma.</p><p>As informações fornecidas são utilizadas para as finalidades relacionadas ao serviço. Dados de acesso e registros técnicos podem ser tratados para prevenir abusos, manter a disponibilidade e diagnosticar falhas.</p><p>Não envie senhas, dados bancários completos ou informações sensíveis desnecessárias nas conversas. O acesso a informações de conta deve ser protegido por autenticação e controles técnicos.</p><p>Para solicitar esclarecimentos, correção ou exclusão de dados, utilize a página de Contato. Solicitações podem exigir confirmação de identidade e análise dos registros legalmente necessários.</p></StandardInfoPage>,
});
