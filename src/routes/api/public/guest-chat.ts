import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { rpc } from "@/server/supabase-rest";

const GUEST_LIMIT = 15;

const Body = z.object({
  name: z.string().trim().max(40).optional().default(""),
  lang: z.enum(["en", "pt", "es", "fr", "de", "it"]),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(6000) }))
    .max(200)
    .transform((a) => a.slice(-12)),
});

const LANG = { en: "English", pt: "Brazilian Portuguese", es: "Spanish", fr: "French", de: "German", it: "Italian" } as const;

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function readCookie(request: Request, name: string): string | undefined {
  const raw = request.headers.get("cookie");
  if (!raw) return undefined;
  for (const chunk of raw.split(";")) {
    const separator = chunk.indexOf("=");
    if (separator < 0) continue;
    if (chunk.slice(0, separator).trim() !== name) continue;
    const value = chunk.slice(separator + 1).trim();
    return value || undefined;
  }
  return undefined;
}

/** Hash do visitante: cookie anônimo quando existe, senão IP + user-agent. Sem PII. */
async function fingerprint(request: Request): Promise<string> {
  const visitor = readCookie(request, "chq_vid") ?? "";
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const agent = request.headers.get("user-agent") ?? "";
  const seed = visitor ? `vid:${visitor}` : `ip:${ip}|ua:${agent}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(seed));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Segunda trava, por IP: sem ela, quem troca o cookie a cada pedido ganha 5 mensagens novas toda vez
 * (o servidor aceita qualquer valor de cookie). Usa a mesma função de cota do banco, com outra chave e limite maior,
 * para não punir quem divide o mesmo IP (escola, rede móvel). Ajustável por CLARA_GUEST_IP_LIMIT (padrão 40 por dia).
 */
async function ipFingerprint(request: Request): Promise<string | null> {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`ipday:${ip}`));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const guestIpLimit = () => (Number(process.env["CLARA_GUEST_IP_LIMIT"]) > 0 ? Math.floor(Number(process.env["CLARA_GUEST_IP_LIMIT"])) : 40);

type Quota = { allowed: boolean; used: number; unavailable?: boolean };

/** Cota é obrigatória: se o banco não validar, não libera conversa ilimitada. */
async function consumeQuota(fp: string, limit: number = GUEST_LIMIT): Promise<Quota> {
  try {
    // RPC `security definer` liberada para `anon`: não precisa de service role.
    const data = await rpc<number>("consume_guest_message", {
      _fp: fp,
      _limit: limit,
    });
    const used = Number(data);
    if (!Number.isFinite(used)) return { allowed: false, used: GUEST_LIMIT, unavailable: true };
    if (used < 0) return { allowed: false, used: GUEST_LIMIT };
    return { allowed: true, used };
  } catch (e) {
    console.error("[guest-chat] cota indisponível:", e instanceof Error ? e.message : e);
    return { allowed: false, used: GUEST_LIMIT, unavailable: true };
  }
}

export const Route = createFileRoute("/api/public/guest-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json(400, { error: "invalid" });
        const { name, lang, messages } = parsed.data;

        const { looksLikeSecret, SECRET_REPLY } = await import("@/lib/clara/guard");
        if (looksLikeSecret(messages.map((m) => m.content).join("\n"))) {
          return json(200, { text: SECRET_REPLY, engine: "guard", used: 0, limit: GUEST_LIMIT, remaining: GUEST_LIMIT, limitReached: false });
        }

        // Perguntas sobre o app (planos, como funciona...) são respondidas localmente: custo zero e NÃO gastam
        // uma das mensagens da degustação.
        const { localAnswer } = await import("@/lib/clara/knowledge");
        const asked = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
        const localFirst = localAnswer(asked);
        if (localFirst) return json(200, { text: localFirst, engine: "local", limit: GUEST_LIMIT, limitReached: false });

        // Funil de degustação: exatamente 15 mensagens por visitante ao dia.
        const quota = await consumeQuota(await fingerprint(request));
        if (!quota.allowed) {
          if (quota.unavailable) return json(503, { error: "quota_unavailable", message: "Não foi possível validar a cota gratuita. Tente novamente mais tarde." });
          return json(402, { error: "limit", limit: GUEST_LIMIT, used: GUEST_LIMIT });
        }
        const remaining = Math.max(0, GUEST_LIMIT - quota.used);
        // Trava por IP (anti-abuso de cookie trocado). Se o banco não responder, não bloqueia o visitante.
        const ipFp = await ipFingerprint(request);
        if (ipFp) {
          const ipQuota = await consumeQuota(ipFp, guestIpLimit());
          if (!ipQuota.allowed && !ipQuota.unavailable) return json(402, { error: "limit", limit: GUEST_LIMIT, used: GUEST_LIMIT });
        }

        const { CLARA_IDENTITY, guestPacing } = await import("@/lib/clara/persona");
        const { CLARA_ENEM_STATS_SUMMARY } = await import("@/data/enem-stats-2022-2025");
        const { CLARA_PARETO_INSTRUCTIONS } = await import("@/lib/clara/pareto");
        const first = messages.filter((m) => m.role === "user").length <= 1;
        const system = `${CLARA_IDENTITY}\n${guestPacing(quota.used, GUEST_LIMIT)}\nSpeak in ${LANG[lang]} unless the user writes in another language. ${name ? `The person is ${name}.` : "You do not know the person's name yet."}${first ? " Esta é a primeira mensagem do visitante." : ""}\n${CLARA_ENEM_STATS_SUMMARY}\n${CLARA_PARETO_INSTRUCTIONS}`;
        const history = messages.length
          ? messages
          : [{ role: "user" as const, content: name ? `Hi, I'm ${name}.` : "Hi." }];

        const { claraComplete, claraStream } = await import("@/lib/clara/router.server");
        const { publicContext } = await import("@/lib/public-knowledge.server");
        const lastUser = [...history].reverse().find((m) => m.role === "user")?.content ?? "";
        const ref = await publicContext(lastUser, lang);
        const { buildCalcContext } = await import("@/lib/clara/calc");
        const calcContext = buildCalcContext(lastUser);
        let enemContext = "";
        const { detectEnemQuestionRequest, fetchEnemQuestion } = await import("@/lib/clara/enem.server");
        const enemHistoryContext = history.map((message) => message.content).join("\n");
        const enemRequest = detectEnemQuestionRequest(lastUser, enemHistoryContext);
        if (enemRequest) {
          const question = await fetchEnemQuestion({ ...enemRequest, random: true }).catch(() => null);
          if (question) {
            const { formatEnemQuestionForStudent } = await import("@/lib/clara/enem.server");
            const directQuestion = formatEnemQuestionForStudent(question, { pareto: Boolean(enemRequest.pareto) });
            const meta = { used: quota.used, limit: GUEST_LIMIT, remaining, limitReached: remaining === 0 };
            return json(200, { text: directQuestion, engine: "enem-official", ...meta });
          }
        }
        let searchContext = "";
        if (!enemRequest) {
          try {
            const { needsWebSearch } = await import("@/lib/clara/search-trigger");
            if (needsWebSearch(lastUser)) {
              const { searchWebAndPublicDatabases } = await import("@/lib/web-search.server");
              let timeout: ReturnType<typeof setTimeout> | undefined;
              try {
                const result = await Promise.race([
                  searchWebAndPublicDatabases(lastUser, lang),
                  new Promise<{ context: string }>((resolve) => {
                    timeout = setTimeout(() => resolve({ context: "" }), 8000);
                  }),
                ]);
                searchContext = result.context ?? "";
              } finally {
                if (timeout) clearTimeout(timeout);
              }
            }
          } catch (error) {
            console.warn("[guest-chat] pesquisa externa indisponível:", error);
            searchContext = "";
          }
        }
        const { buildSelfCheckRules } = await import("@/lib/clara/verify");
        const { buildScenarioChecklist } = await import("@/lib/clara/scenarios");
        const scenarioRules = buildScenarioChecklist(lastUser);
        let editalContext = "";
        try {
          const { prepararContextoEditais } = await import("@/lib/clara/editais/brief");
          const editalCtx = await prepararContextoEditais(lastUser, { allowFetch: false });
          if (editalCtx?.context) editalContext = editalCtx.context;
        } catch (error) {
          console.warn("[guest-chat] contexto de editais indisponível:", error);
        }
        const selfCheckRules = buildSelfCheckRules({
          hasCalc: Boolean(calcContext),
          hasSearch: Boolean(searchContext),
          isAdvanced: false,
        });
        const sys = [
          ref ? system + "\nUse this free public reference only if relevant: " + ref : system,
          calcContext,
          searchContext,
          selfCheckRules,
          scenarioRules,
          editalContext,
          enemContext,
        ].filter(Boolean).join("\n\n");
        if (request.headers.get("x-clara-stream") === "1") {
          const stream = await claraStream(sys, history, {
            maxTier: "pedagogical",
            maxTokensCap: 600,
            totalDeadlineMs: 30000,
          });
          if (stream) {
            const { claraStreamResponse } = await import("@/lib/clara/stream.server");
            const streamed = claraStreamResponse(stream, async () => {});
            const headers = new Headers(streamed.headers);
            headers.set("X-Chequetto-Remaining", String(remaining));
            headers.set("X-Chequetto-Used", String(quota.used));
            headers.set("X-Chequetto-Limit", String(GUEST_LIMIT));
            return new Response(streamed.body, { status: streamed.status, headers });
          }
        }
        // Visitante: no máximo a camada pedagógica e respostas curtas, para a degustação não gerar custo alto.
        const r = await claraComplete(sys, history, { maxTier: "pedagogical", maxTokensCap: 600, totalDeadlineMs: 30000 });
        const meta = {
          used: quota.used,
          limit: GUEST_LIMIT,
          remaining,
          limitReached: remaining === 0,
        };
        // O visitante nunca deve ver o bloco técnico de registro (a Clara só o usa com aluno logado).
        if (r) return json(200, { text: r.text.replace(/<clara_registro>[\s\S]*?(<\/clara_registro>|$)/gi, "").trim() || r.text, engine: r.provider, ...meta });

        // No pool keys here (e.g. Lovable preview) → built-in AI
        try {
          const { completeText } = await import("@/lib/ai.server");
          const last = history.map((m) => `${m.role}: ${m.content}`).join("\n");
          const text = await completeText({ kind: "lovable" }, sys, last);
          return json(200, { text, engine: "builtin", ...meta });
        } catch (e) {
          console.error("guest fallback failed", e);
          const { providerReport } = await import("@/lib/provider-pool.server");
          const falhas = providerReport()
            .filter((p) => p.keys > 0)
            .map(
              (p) =>
                `${p.provider}: ${p.ultimo_erro ? `erro ${p.ultimo_erro.status}` : "sem resposta"}`,
            )
            .join("; ");
          return json(503, {
            error: "unavailable",
            hint: falhas
              ? `Chaves encontradas, mas nenhuma IA respondeu (${falhas}). Abra /api/public/health?testar=1 para ver o motivo exato.`
              : "Nenhuma chave de IA encontrada. Cadastre GEMINI_API_KEY, GROQ_API_KEY, MISTRAL_API_KEY ou OPENROUTER_API_KEY no Environment e faça redeploy. Veja /api/public/health.",
          });
        }
      },
    },
  },
});
