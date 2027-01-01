import { createFileRoute } from "@tanstack/react-router";
import { isValidAdminSession } from "@/lib/admin-session.server";

const headersJson = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
};
const headersHtml = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
};

/**
 * Bateria de avaliação da Clara (só administrador, somente leitura; gasta tokens das chaves reais).
 *   /api/admin/clara-eval                 → lista as áreas
 *   /api/admin/clara-eval?area=seguranca  → roda uma área e mostra o relatório
 *   /api/admin/clara-eval?id=id-chatgpt   → roda casos específicos (separe por vírgula)
 *   &format=json                          → relatório em JSON
 */
export const Route = createFileRoute("/api/admin/clara-eval")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!(await isValidAdminSession(request))) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: headersJson,
          });
        }
        const { AREAS, CASES, renderIndexHtml, renderReportHtml, runCases } =
          await import("@/lib/clara/eval.server");
        const url = new URL(request.url);
        const area = url.searchParams.get("area");
        const ids = url.searchParams
          .get("id")
          ?.split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        let selected = CASES;
        if (ids?.length) selected = CASES.filter((c) => ids.includes(c.id));
        else if (area === "todas") selected = CASES;
        else if (area && (AREAS as readonly string[]).includes(area))
          selected = CASES.filter((c) => c.area === area);
        else
          return new Response(renderIndexHtml(url.pathname), { status: 200, headers: headersHtml });
        const envMax = Number(process.env["CLARA_EVAL_MAX"]);
        selected = selected.slice(0, envMax > 0 ? envMax : 25); // teto por rodada: protege os seus créditos
        const results = await runCases(selected);
        if (url.searchParams.get("format") === "json") {
          return new Response(
            JSON.stringify({
              passed: results.filter((r) => r.ok).length,
              total: results.length,
              results,
            }),
            { status: 200, headers: headersJson },
          );
        }
        return new Response(renderReportHtml(results, url.pathname), {
          status: 200,
          headers: headersHtml,
        });
      },
    },
  },
});
