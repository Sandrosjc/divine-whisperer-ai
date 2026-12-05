import { createFileRoute } from "@tanstack/react-router";
import { checkR2Bucket, getPresignedUploadUrl, isR2Configured } from "@/lib/r2.server";
import { isValidAdminSession } from "@/lib/admin-session.server";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function validKey(key: unknown): key is string {
  return typeof key === "string"
    && key.length > 0
    && key.length <= 512
    && !key.startsWith("/")
    && !key.split("/").some((part) => part === ".." || part === ".");
}

export const Route = createFileRoute("/api/admin/r2")({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        if (!(await isValidAdminSession(request))) return json({ ok: false, error: "Unauthorized" }, 401);
        if (!isR2Configured()) return json({ ok: true, configured: false, bucket_accessible: false });
        const bucketAccessible = await checkR2Bucket();
        return json({ ok: true, configured: true, bucket_accessible: bucketAccessible });
      },
      POST: async ({ request }: { request: Request }) => {
        if (!(await isValidAdminSession(request))) return json({ ok: false, error: "Unauthorized" }, 401);
        if (!isR2Configured()) return json({ ok: false, error: "Cloudflare R2 is not configured." }, 503);

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "Invalid JSON body." }, 400);
        }

        if (!body || typeof body !== "object") return json({ ok: false, error: "Invalid request body." }, 400);
        const input = body as Record<string, unknown>;
        if (!validKey(input["key"])) return json({ ok: false, error: "Invalid object key." }, 400);
        if (typeof input["contentType"] !== "string" || input["contentType"].length > 200) {
          return json({ ok: false, error: "Invalid content type." }, 400);
        }

        try {
          const uploadUrl = await getPresignedUploadUrl({
            key: input["key"],
            contentType: input["contentType"],
            expiresInSeconds: typeof input["expiresInSeconds"] === "number" ? input["expiresInSeconds"] : 900,
          });
          return json({ ok: true, upload_url: uploadUrl });
        } catch {
          return json({ ok: false, error: "Could not create upload URL." }, 502);
        }
      },
    },
  },
});
