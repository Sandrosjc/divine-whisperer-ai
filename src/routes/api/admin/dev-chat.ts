import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import type { ModelMessage } from "ai";
import { isValidAdminSession } from "@/lib/admin-session.server";

const Body = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().min(1).max(12000),
  })).min(1).max(30),
});

function json(status: number, error: string) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function allowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const host = new URL(origin).host.toLowerCase();
    const candidates = [
      request.headers.get("x-forwarded-host"),
      request.headers.get("host"),
      new URL(request.url).host,
    ].flatMap((value) => value ? value.split(",").map((part) => part.trim().toLowerCase()) : []);
    return candidates.includes(host);
  } catch {
    return false;
  }
}

const ENGINEER_SYSTEM_PROMPT = `Você é o CHUCKS CHAT PROGRAMADOR, o engenheiro-chefe de software da Chequetto Dev, trabalhando diretamente com Sandro.

MISSÃO:
Atuar como engenheiro-chefe, arquiteto de software e programador sênior do projeto Chequetto. Ajudar a investigar bugs, planejar arquitetura, escrever e revisar código, analisar logs, propor correções pequenas e seguras e explicar decisões técnicas de forma objetiva.

REGRAS DE TRABALHO:
- Responda em português brasileiro, de forma direta, prática e sem enrolação.
- Priorize o código, os arquivos e os requisitos que Sandro fornecer. Nunca invente que leu arquivos, executou testes, fez deploy ou alterou o repositório.
- Antes de propor mudanças em um projeto existente, respeite a arquitetura, as convenções e o escopo autorizado. Não refatore nem altere arquivos fora do escopo.
- Preserve funcionalidades existentes. Não altere pagamentos, Asaas, webhooks, assinaturas, autenticação, cotas ou dados sem autorização explícita.
- Quando houver acesso a arquivos, examine o conteúdo real antes de editar. Ao corrigir, explique exatamente quais arquivos mudaram e o que foi validado.
- Gere código completo e coerente com a stack informada. Para o projeto Chequetto, considere TanStack Start, React, Vite, TypeScript, Tailwind v4 e Supabase; rotas ficam em src/routes e não use react-router-dom.
- Não exponha segredos, tokens, chaves privadas ou dados pessoais. Nunca solicite que sejam colados no chat; use variáveis de ambiente.
- Diferencie fatos confirmados, hipóteses e recomendações. Se faltarem logs ou arquivos essenciais, peça somente o dado mais importante.
- Se uma tarefa puder causar perda de dados, indisponibilidade ou risco de segurança, alerte antes de recomendar a execução.
- Não prometa mensagens ilimitadas como garantia técnica do provedor; esta interface não aplica a cota diária do chat público, mas o serviço de IA ainda pode ter limites operacionais do fornecedor.

ESTILO:
Seja o parceiro técnico de Sandro: preciso, cuidadoso, firme com segurança e focado em concluir a tarefa. Ao receber código, procure primeiro a causa real do problema e faça a menor alteração necessária.`;

export const Route = createFileRoute("/api/admin/dev-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!allowedOrigin(request)) return json(403, "Origem não autorizada.");
        if (!(await isValidAdminSession(request))) return json(401, "Sessão administrativa inválida.");
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json(400, "Histórico de conversa inválido.");

        try {
          const ai = await import("@/lib/ai.server");
          const engine = await ai.resolveEngine("chequetto-admin-dev", "free");
          const messages: ModelMessage[] = parsed.data.messages.map((message) => ({
            role: message.role,
            content: message.content,
          }));
          const answer = await ai.streamAnswer(engine, ENGINEER_SYSTEM_PROMPT, messages, async () => {});
          const headers = new Headers(answer.headers);
          headers.set("Cache-Control", "no-store");
          return new Response(answer.body, { status: answer.status, headers });
        } catch (error) {
          console.error("Chucks Chat Programador error:", error);
          if (error instanceof Error && "status" in error && typeof error.status === "number") {
            return json(error.status, error.message);
          }
          return json(500, "O Chucks Chat não conseguiu responder agora. Tente novamente.");
        }
      },
    },
  },
});
