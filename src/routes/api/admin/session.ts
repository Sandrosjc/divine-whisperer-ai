import { createFileRoute } from "@tanstack/react-router";
import { adminSessionCookie, clearAdminSessionCookie, createAdminSessionToken, isValidAdminSession } from "@/lib/admin-session.server";

const ADMIN_EMAIL = "sjc369sjc@gmail.com";
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map<string, { count: number; since: number }>();

function json(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });
}

function allowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return !origin || new URL(origin).host === new URL(request.url).host;
}

function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

export const Route = createFileRoute("/api/admin/session")({
  server: {
    handlers: {
      GET: async ({ request }) => isValidAdminSession(request)
        ? json(200, { authenticated: true })
        : json(401, { authenticated: false }),
      POST: async ({ request }) => {
        if (!allowedOrigin(request)) return json(403, { error: "forbidden" });
        const password = process.env["ADMIN_PASSWORD"];
        if (!password || password.length < 12) return json(503, { error: "not_configured" });
        const key = clientKey(request);
        const now = Date.now();
        const previous = attempts.get(key);
        if (previous && now - previous.since < WINDOW_MS && previous.count >= MAX_ATTEMPTS) {
          return json(429, { error: "too_many_attempts" }, { "Retry-After": String(Math.ceil((WINDOW_MS - (now - previous.since)) / 1000)) });
        }
        const body = await request.json().catch(() => null) as { email?: unknown; password?: unknown } | null;
        const suppliedEmail = typeof body?.email === "string" && body.email.length <= 255 ? body.email.trim().toLowerCase() : "";
        const supplied = typeof body?.password === "string" && body.password.length <= 256 ? body.password : "";
        const digest = async (value: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
        const [expectedEmail, receivedEmail, expected, received] = await Promise.all([digest(ADMIN_EMAIL), digest(suppliedEmail), digest(password), digest(supplied)]);
        let difference = 0;
        for (let i = 0; i < expectedEmail.length; i++) difference |= expectedEmail[i] ^ receivedEmail[i];
        for (let i = 0; i < expected.length; i++) difference |= expected[i] ^ received[i];
        if (difference !== 0) {
          const active = previous && now - previous.since < WINDOW_MS ? previous : { count: 0, since: now };
          attempts.set(key, { count: active.count + 1, since: active.since });
          return json(401, { error: "invalid_password" });
        }
        attempts.delete(key);
        const token = await createAdminSessionToken();
        return json(200, { authenticated: true }, { "Set-Cookie": adminSessionCookie(request, token) });
      },
      DELETE: async ({ request }) => json(200, { authenticated: false }, { "Set-Cookie": clearAdminSessionCookie(request) }),
    },
  },
});
