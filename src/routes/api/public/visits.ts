import { createFileRoute } from "@tanstack/react-router";
import { authUser, isForbidden, rpc } from "@/server/supabase-rest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppDatabase } from "@/lib/app-database";

const VISITOR_COOKIE = "chq_vid";
const VISITOR_MAX_AGE = 60 * 60 * 24 * 365;

type StatsRow = { total: number | string | null; unicos: number | string | null };

function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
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
    if (!value) continue;
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return undefined;
}

/** O cookie guarda um id aleatório; o banco guarda apenas o hash (sem PII). */
async function hashVisitor(id: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function decodeHeader(value: string | null): string {
  if (!value) return "";
  try { return decodeURIComponent(value).trim().slice(0, 100); }
  catch { return value.trim().slice(0, 100); }
}

function classifyDevice(ua: string): { device: string; browser: string; os: string } {
  const value = ua.toLowerCase();
  const device = /ipad|tablet|kindle|silk/.test(value) ? "tablet" : /mobile|iphone|ipod|android/.test(value) ? "celular" : "computador";
  const browser = /edg\//.test(value) ? "Edge" : /opr\//.test(value) ? "Opera" : /firefox\//.test(value) ? "Firefox" : /chrome\//.test(value) ? "Chrome" : /safari\//.test(value) ? "Safari" : "Outro";
  const os = /android/.test(value) ? "Android" : /iphone|ipad|ipod/.test(value) ? "iOS" : /windows/.test(value) ? "Windows" : /mac os|macintosh/.test(value) ? "macOS" : /linux/.test(value) ? "Linux" : "Outro";
  return { device, browser, os };
}

function getReferrerSource(raw: string, ownHost: string): string {
  if (!raw) return "Acesso direto";
  try {
    const host = new URL(raw).hostname.toLowerCase().replace(/^www\./, "");
    const normalizedOwnHost = ownHost.toLowerCase().replace(/^www\./, "");
    if (!host || host === normalizedOwnHost || host.endsWith("." + normalizedOwnHost)) return "Acesso direto";
    return host.slice(0, 120);
  } catch { return "Acesso direto"; }
}
function toCount(value: number | string | null | undefined): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

export const Route = createFileRoute("/api/public/visits")({
  server: {
    handlers: {
      /**
       * Registra uma visita pela RPC `track_visit` (security definer, liberada
       * para `anon`). Nunca devolve números: contagem é só para admin.
       */
      POST: async ({ request }: { request: Request }) => {
        try {
          const url = new URL(request.url);
          const cfIp = request.headers.get("cf-connecting-ip")?.trim();
          const forwardedIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
          const realIp = request.headers.get("x-real-ip")?.trim();
          const requestIp = cfIp || forwardedIp || realIp;
          const existing = readCookie(request, VISITOR_COOKIE);
          const visitorId = requestIp || existing || crypto.randomUUID();
          const visitorHash = await hashVisitor(visitorId);
          const path = url.searchParams.get("path")?.slice(0, 200) || "/";
          const ua = request.headers.get("user-agent") || "";
          const device = classifyDevice(ua);
          const countryCode = (request.headers.get("x-vercel-ip-country") || request.headers.get("cf-ipcountry") || "").trim().slice(0, 2).toUpperCase();
          const regionCode = (request.headers.get("x-vercel-ip-country-region") || "").trim().slice(0, 12).toUpperCase();
          const city = decodeHeader(request.headers.get("x-vercel-ip-city"));
          const referrer = url.searchParams.get("referrer") || "";

          const inserted = await rpc<boolean>("track_visit", { _hash: visitorHash, _path: path });
          try {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const admin = supabaseAdmin as SupabaseClient<AppDatabase>;
            const source = getReferrerSource(referrer, url.hostname);
            const metadata: Record<string, unknown> = {
              ...(countryCode ? { country_code: countryCode } : {}),
              ...(regionCode ? { region_code: regionCode } : {}),
              ...(city ? { city } : {}),
              device_type: device.device,
              browser: device.browser,
              operating_system: device.os,
              ...(inserted || source !== "Acesso direto" ? { referrer_source: source } : {}),
            };
            const { error } = await admin.from("page_visits").update(metadata).eq("visitor_hash", visitorHash);
            if (error) throw error;
          } catch (metadataError) {
            // A coleta complementar nunca pode interromper o registro básico da visita.
            console.error("[visits] falha ao salvar metadados:", metadataError instanceof Error ? metadataError.message : metadataError);
          }

          const secure = url.protocol === "https:" ? "; Secure" : "";
          const headers = requestIp || existing
            ? {}
            : {
                "Set-Cookie": `${VISITOR_COOKIE}=${encodeURIComponent(visitorId)}; Path=/; Max-Age=${VISITOR_MAX_AGE}; HttpOnly; SameSite=Lax${secure}`,
              };
          return json(200, { ok: true }, headers);
        } catch (e) {
          // Função ainda não criada ou banco indisponível: a home continua funcionando.
          console.error("[visits] falha ao registrar visita:", e instanceof Error ? e.message : e);
          return json(200, { ok: false });
        }
      },

      /**
       * Total e visitantes únicos. Exige sessão válida e papel de admin — checado
       * dentro da RPC (`has_role(auth.uid(),'admin')`), que recebe o JWT do usuário.
       * `?admin=1` na URL nunca é autorização.
       */
      GET: async ({ request }: { request: Request }) => {
        try {
          const token = (request.headers.get("authorization") ?? "")
            .replace(/^Bearer\s+/i, "")
            .trim();
          if (!token) return json(401, { error: "unauthorized" });

          const user = await authUser(token);
          if (!user) return json(401, { error: "unauthorized" });

          const data = await rpc<StatsRow[] | StatsRow | null>("page_visits_stats", {}, token);
          const row = (Array.isArray(data) ? data[0] : data) ?? undefined;
          return json(200, {
            total: toCount(row?.total),
            unique: toCount(row?.unicos),
            admin: true,
          });
        } catch (e) {
          if (isForbidden(e)) return json(403, { error: "forbidden" });
          console.error("[visits] falha ao ler contagem:", e instanceof Error ? e.message : e);
          return json(200, { total: 0, unique: 0 });
        }
      },
    },
  },
});
