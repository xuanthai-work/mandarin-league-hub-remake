import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createSignedUrlCache } from "@/lib/signed-url-cache";

const SIGN_TTL_SEC = 60 * 60 * 24; // link sống 24 giờ
const MAX_CACHE_ENTRIES = 1000;
const makeSignedCache = () =>
  createSignedUrlCache({
    ttlMs: SIGN_TTL_SEC * 1000,
    minRemainingMs: 6 * 60 * 60 * 1000, // còn dưới 6 giờ thì ký lại => một URL ổn định ~18 giờ
  });

let signedCache = makeSignedCache();
let cacheCount = 0;

/** Signs missing paths via `signBatch` and caches them by `${bucket}/${path}` to keep public URLs stable. */
export async function signWithCache(
  bucket: string,
  allowed: string[],
  signBatch: (
    paths: string[],
    ttlSec: number,
  ) => Promise<{ path: string | null; signedUrl: string | null }[]>,
  now = Date.now(),
): Promise<Record<string, string>> {
  if (!allowed.length) return {};
  const prefix = `${bucket}/`;
  const { hits, misses } = signedCache.split(
    allowed.map((p) => `${prefix}${p}`),
    now,
  );
  const out: Record<string, string> = {};
  for (const [k, url] of hits) out[k.slice(prefix.length)] = url;

  if (misses.length) {
    if (cacheCount + misses.length > MAX_CACHE_ENTRIES) {
      signedCache = makeSignedCache();
      cacheCount = 0;
    }
    const missingPaths = misses.map((k) => k.slice(prefix.length));
    const signed = await signBatch(missingPaths, SIGN_TTL_SEC);
    for (const s of signed) {
      if (!s.path || !s.signedUrl) continue;
      out[s.path] = s.signedUrl;
      signedCache.set(`${prefix}${s.path}`, s.signedUrl, now);
      cacheCount += 1;
    }
  }
  return out;
}

/** Signs images only for content that is publicly published; storage itself is not readable by visitors. */
const signPublicImages = createServerFn({ method: "POST" })
  .validator((d) =>
    z
      .object({
        bucket: z.enum(["activity-banners", "news-covers", "partner-logos"]),
        paths: z.array(z.string().min(1).max(300)).max(200),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    if (!data.paths.length) return {} as Record<string, string>;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let allowed: string[] = [];
    if (data.bucket === "activity-banners") {
      const { data: r } = await supabaseAdmin
        .from("activities")
        .select("banner_path")
        .in("banner_path", data.paths)
        .in("manual_status", ["published", "cancelled"])
        .is("deleted_at", null);
      allowed = (r ?? []).map((x) => x.banner_path);
    } else if (data.bucket === "news-covers") {
      const { data: r } = await supabaseAdmin
        .from("news_articles")
        .select("cover_path")
        .in("cover_path", data.paths)
        .eq("status", "published")
        .is("deleted_at", null);
      allowed = (r ?? []).map((x) => x.cover_path);
    } else {
      const { data: r } = await supabaseAdmin
        .from("partners")
        .select("logo_path")
        .in("logo_path", data.paths)
        .eq("is_active", true)
        .is("deleted_at", null);
      allowed = (r ?? []).map((x) => x.logo_path);
    }
    allowed = [...new Set(allowed.filter(Boolean))];
    return signWithCache(data.bucket, allowed, async (paths, ttlSec) => {
      const { data: signed } = await supabaseAdmin.storage
        .from(data.bucket)
        .createSignedUrls(paths, ttlSec);
      return signed ?? [];
    });
  });

/** Public signed URLs first; remaining paths (drafts) are signed with the caller's own access (managers only). */
export async function signImages(
  bucket: "activity-banners" | "news-covers" | "partner-logos",
  paths: string[],
) {
  const uniq = [...new Set(paths.filter(Boolean))];
  const map = new Map<string, string>();
  if (!uniq.length) return map;
  try {
    const pub = await signPublicImages({ data: { bucket, paths: uniq } });
    for (const [k, v] of Object.entries(pub)) map.set(k, v);
  } catch {
    /* fall through */
  }
  const rest = uniq.filter((p) => !map.has(p));
  if (rest.length) {
    const { supabase } = await import("@/integrations/supabase/client");
    const { data } = await supabase.storage.from(bucket).createSignedUrls(rest, 60 * 60 * 6);
    for (const d of data ?? []) if (d.path && d.signedUrl) map.set(d.path, d.signedUrl);
  }
  return map;
}
