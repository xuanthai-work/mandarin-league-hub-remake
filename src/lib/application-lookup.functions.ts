import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { deptName, type Choice } from "./recruitment";

export type LookupResult = {
  code: string;
  full_name: string;
  period: string;
  created_at: string;
  status: string;
  choices: { department: string; position: string }[];
  message: string;
};

// Best-effort per-IP throttle (per server instance): 8 requests per 10 minutes.
const hits = new Map<string, number[]>();
const WINDOW = 10 * 60_000,
  LIMIT = 8;

function checkRateLimit(limitMsg: string): string | null {
  const ip =
    getRequestHeader("cf-connecting-ip") ??
    getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (list.length >= LIMIT) return limitMsg;
  list.push(now);
  hits.set(ip, list);
  return null;
}

/** Public, minimal-field lookup by application code or email. Never returns contact data, answers, files or notes. */
export const lookupApplication = createServerFn({ method: "POST" })
  .validator((d) =>
    z.object({ query: z.string().trim().min(3).max(200), captcha: z.string().max(4000) }).parse(d),
  )
  .handler(
    async ({
      data,
    }): Promise<{ ok: true; results: LookupResult[] } | { ok: false; error: string }> => {
      const { verifyRecaptcha, CAPTCHA_ERROR } = await import("./recaptcha.server");
      if (!(await verifyRecaptcha(data.captcha))) return { ok: false, error: CAPTCHA_ERROR };
      const rateErr = checkRateLimit("Bạn tra cứu quá nhiều lần. Vui lòng thử lại sau 10 phút.");
      if (rateErr) return { ok: false, error: rateErr };
      await new Promise((r) => setTimeout(r, 400));

      const q = data.query.trim();
      const isEmail = q.includes("@");
      if (!isEmail && !/^TML-APP-\d{4}-\d{6}$/i.test(q)) return { ok: true, results: [] };
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      let sel = supabaseAdmin
        .from("candidate_applications")
        .select(
          "code, full_name, choices, status, created_at, candidate_message, recruitment_periods(name)",
        )
        .order("created_at", { ascending: false })
        .limit(10);
      sel = isEmail
        ? sel.ilike("email", q.replace(/[%_\\]/g, "\\$&"))
        : sel.eq("code", q.toUpperCase());
      const { data: rows, error } = await sel;
      if (error) return { ok: false, error: "Không thể tra cứu lúc này. Vui lòng thử lại sau." };
      return {
        ok: true,
        results: (rows ?? []).map((r) => ({
          code: r.code,
          full_name: r.full_name,
          status: r.status,
          created_at: r.created_at,
          message: r.candidate_message ?? "",
          period: (r.recruitment_periods as { name: string } | null)?.name ?? "",
          choices: ((r.choices ?? []) as Choice[]).map((c) => ({
            department: deptName(c.department),
            position: c.position,
          })),
        })),
      };
    },
  );

/** Applicant self-withdrawal: requires reCAPTCHA + matching code, email, and phone. */
export const withdrawApplication = createServerFn({ method: "POST" })
  .validator((d) =>
    z
      .object({
        code: z
          .string()
          .trim()
          .regex(/^TML-APP-\d{4}-\d{6}$/i),
        email: z.string().trim().email().max(200),
        phone: z.string().trim().min(8).max(30),
        captcha: z.string().max(4000),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<{ ok: true } | { ok: false; error: string }> => {
    const { verifyRecaptcha, CAPTCHA_ERROR } = await import("./recaptcha.server");
    if (!(await verifyRecaptcha(data.captcha))) return { ok: false, error: CAPTCHA_ERROR };
    const rateErr = checkRateLimit("Bạn thao tác quá nhiều lần. Vui lòng thử lại sau 10 phút.");
    if (rateErr) return { ok: false, error: rateErr };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: outcome, error } = await supabaseAdmin.rpc("withdraw_application", {
      _code: data.code,
      _email: data.email,
      _phone: data.phone,
    });
    if (error) return { ok: false, error: "Không thể rút đơn lúc này. Vui lòng thử lại sau." };
    if (outcome === "mismatch") {
      return { ok: false, error: "Email hoặc số điện thoại không khớp với hồ sơ này." };
    }
    if (outcome === "not_allowed") {
      return {
        ok: false,
        error: "Hồ sơ này không thể tự rút. Vui lòng liên hệ hr@themandarinleague.com.",
      };
    }
    if (outcome === "ok") return { ok: true };
    return { ok: false, error: "Không thể rút đơn lúc này. Vui lòng thử lại sau." };
  });
