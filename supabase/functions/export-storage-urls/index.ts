import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

const BodySchema = z.object({
  bucket: z.string().trim().min(1).max(100),
  paths: z.array(
    z.string().min(1).max(1024).refine((path) => !path.startsWith("/") && !path.includes("\0"), {
      message: "Each path must be a valid storage object path",
    }),
  ).min(1).max(500),
});

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: "Storage signing is not configured" }, 500);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);
    const syncSecret = req.headers.get("x-sync-secret");
    if (!syncSecret) return jsonResponse({ error: "Unauthorized" }, 401);

    // The database function performs the same private.sync_secrets check as both exports.
    // An empty bucket validates the secret without returning any storage rows.
    const { error: authError } = await admin.rpc("sync_export_storage", {
      p_bucket: "",
      p_offset: 0,
    }, { headers: { "x-sync-secret": syncSecret } });
    if (authError) {
      return jsonResponse(
        { error: authError.code === "42501" ? "Unauthorized" : "Authorization check failed" },
        authError.code === "42501" ? 401 : 500,
      );
    }

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return jsonResponse({ error: parsed.error.flatten().fieldErrors }, 400);
    }
    const { bucket, paths } = parsed.data;

    const signedByPath = new Map<string, string>();
    for (let index = 0; index < paths.length; index += 100) {
      const chunk = paths.slice(index, index + 100);
      const { data, error } = await admin.storage.from(bucket).createSignedUrls(chunk, 3600);
      if (error) return jsonResponse({ error: "Could not create signed URLs" }, 400);

      for (const item of data ?? []) {
        if (!item.path || item.error || !item.signedURL) {
          return jsonResponse({ error: `Could not sign path: ${item.path ?? "unknown"}` }, 404);
        }
        signedByPath.set(item.path, item.signedURL);
      }
    }

    const files = paths.map((path) => {
      const url = signedByPath.get(path);
      if (!url) throw new Error(`Missing signed URL for ${path}`);
      return { path, url };
    });

    return jsonResponse({ bucket, expires_in: 3600, file_count: files.length, files });
  } catch (error) {
    console.error("export-storage-urls failed", error instanceof Error ? error.message : "Unknown error");
    return jsonResponse({ error: "Could not create signed URLs" }, 500);
  }
});
