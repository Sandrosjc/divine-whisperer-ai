import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

const COOKIE_NAME = "chq_admin_session";
const encoder = new TextEncoder();

function getSecret(): string | null {
  return process.env["ADMIN_SESSION_SECRET"] || process.env["ADMIN_PASSWORD"] || process.env["SUPABASE_SERVICE_ROLE_KEY"] || null;
}

function readCookie(request: Request, name: string): string | undefined {
  const raw = request.headers.get("cookie");
  if (!raw) return undefined;
  for (const part of raw.split(";")) {
    const index = part.indexOf("=");
    if (index < 0 || part.slice(0, index).trim() !== name) continue;
    return part.slice(index + 1).trim();
  }
  return undefined;
}

async function signature(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signed = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return Array.from(new Uint8Array(signed), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function createAdminSessionToken(): Promise<string> {
  const secret = getSecret();
  if (!secret || secret.length < 6) throw new Error("Administrative session secret must contain at least 6 characters.");
  const expiresAt = Math.floor(Date.now() / 1000) + 8 * 60 * 60;
  const payload = String(expiresAt);
  return payload + "." + await signature(payload, secret);
}

export async function isValidAdminSession(request: Request): Promise<boolean> {
  const secret = getSecret();
  if (!secret || secret.length < 6) return false;
  const token = readCookie(request, COOKIE_NAME);
  if (!token) return false;
  const [expiresText, suppliedSignature, extra] = token.split(".");
  if (!expiresText || !suppliedSignature || extra !== undefined || !/^\d{10}$/.test(expiresText)) return false;
  const expiresAt = Number(expiresText);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000)) return false;
  const expected = await signature(expiresText, secret);
  if (expected.length !== suppliedSignature.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ suppliedSignature.charCodeAt(i);
  return difference === 0;
}

export function adminSessionCookie(request: Request, token: string): string {
  const isHttps = new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  const secure = isHttps ? "; Secure" : "";
  return `${COOKIE_NAME}=${token}; Path=/; Max-Age=28800; HttpOnly; SameSite=Lax${secure}`;
}

export function clearAdminSessionCookie(request: Request): string {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure}`;
}

export const requireAdminSession = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const request = getRequest();
  if (!request || !(await isValidAdminSession(request))) throw new Error("Unauthorized: administrative session required.");
  return next({ context: { adminSession: true } });
});
