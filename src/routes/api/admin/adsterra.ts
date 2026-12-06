import { createFileRoute } from "@tanstack/react-router";
import { isValidAdminSession } from "@/lib/admin-session.server";

const API_BASE = "https://api3.adsterratools.com/publisher";

// Resolve the publisher secret at request time without exposing it to the client.
// Include the exact legacy environment-variable name configured in production.
function getAdsterraApiKey(): string | null {
  const runtimeProcess = (globalThis as typeof globalThis & {
    process?: { env?: Record<string, string | undefined> };
  }).process;
  const candidates = [
    runtimeProcess?.env?.["ADSTERRA_API_KEY"],
    runtimeProcess?.env?.["ADSTERRA_PUBLISHER_API_KEY"],
    runtimeProcess?.env?.["ADSTERRA_TOKEN"],
    runtimeProcess?.env?.["Adsterra_Social_Bar"],
    typeof process !== "undefined" ? process.env["ADSTERRA_API_KEY"] : undefined,
    typeof process !== "undefined" ? process.env["Adsterra_Social_Bar"] : undefined,
  ];
  return candidates.find((value) => typeof value === "string" && value.trim().length > 0)?.trim() ?? null;
}
const DATE_RE = /^\\d{4}-\\d{2}-\\d{2}$/;
const GROUPS = new Set(["date", "domain", "placement", "country", "placement_sub_id"]);

function json(status: number, body: unknown) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}

function validDate(value: string | null): value is string {
  if (!value || !DATE_RE.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export const Route = createFileRoute("/api/admin/adsterra")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!(await isValidAdminSession(request))) return json(401, { error: "admin_session_required" });
        const token = getAdsterraApiKey();
        if (!token) return json(503, { error: "adsterra_api_not_configured" });

        const url = new URL(request.url);
        const startDate = url.searchParams.get("start_date");
        const finishDate = url.searchParams.get("finish_date");
        const groupBy = url.searchParams.get("group_by") || "date";
        const domain = url.searchParams.get("domain");
        const placement = url.searchParams.get("placement");

        if (!validDate(startDate) || !validDate(finishDate) || startDate > finishDate) {
          return json(400, { error: "invalid_date_range" });
        }
        const start = new Date(startDate + "T00:00:00Z").valueOf();
        const finish = new Date(finishDate + "T00:00:00Z").valueOf();
        if ((finish - start) / 86400000 > 365) return json(400, { error: "date_range_too_large" });
        if (!GROUPS.has(groupBy)) return json(400, { error: "invalid_group_by" });
        if (domain && !/^\\d{1,20}$/.test(domain)) return json(400, { error: "invalid_domain" });
        if (placement && !/^\\d{1,20}$/.test(placement)) return json(400, { error: "invalid_placement" });

        const params = new URLSearchParams({ start_date: startDate, finish_date: finishDate });
        if (groupBy === "placement_sub_id") params.append("group_by[]", groupBy);
        else params.set("group_by", groupBy);
        if (domain) params.set("domain", domain);
        if (placement) params.set("placement", placement);

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        try {
          const response = await fetch(`${API_BASE}/stats.json?${params.toString()}`, {
            method: "GET",
            headers: { Accept: "application/json", "X-API-Key": token },
            signal: controller.signal,
            cache: "no-store",
          });
          if (!response.ok) {
            const status = response.status === 401 || response.status === 403 ? 502 : response.status === 422 ? 400 : 502;
            return json(status, {
              error: response.status === 401 ? "adsterra_token_invalid" :
                response.status === 403 ? "adsterra_token_expired" :
                response.status === 422 ? "adsterra_query_rejected" : "adsterra_upstream_error",
              upstream_status: response.status,
            });
          }
          const data: unknown = await response.json();
          return json(200, { data, period: { start_date: startDate, finish_date: finishDate }, group_by: groupBy });
        } catch (error) {
          return json(502, { error: error instanceof Error && error.name === "AbortError" ? "adsterra_timeout" : "adsterra_unavailable" });
        } finally {
          clearTimeout(timeout);
        }
      },
    },
  },
});
