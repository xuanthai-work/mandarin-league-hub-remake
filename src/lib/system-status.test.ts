import { describe, expect, it } from "vitest";
import { INTEGRATIONS, buildSystemStatus } from "./system-status";

const ALL_KEYS = INTEGRATIONS.flatMap((it) => [
  ...it.required,
  ...it.optional,
  ...(it.defaulted ?? []),
]);

const envWith = (keys: string[], value = "set") => Object.fromEntries(keys.map((k) => [k, value]));

describe("buildSystemStatus", () => {
  it("marks every integration missing with an empty env", () => {
    const status = buildSystemStatus({});
    expect(status.every((s) => s.level === "missing")).toBe(true);
    expect(status.find((s) => s.id === "supabase_admin")?.missing).toEqual([
      "SUPABASE_URL",
      "SUPABASE_SERVICE_ROLE_KEY",
    ]);
  });

  it("marks every integration ok when every variable is set", () => {
    const status = buildSystemStatus(envWith(ALL_KEYS));
    expect(status.every((s) => s.level === "ok")).toBe(true);
    expect(status.every((s) => s.missing.length === 0)).toBe(true);
    expect(status.every((s) => s.usingDefault.length === 0)).toBe(true);
  });

  it("reports partial when only an optional variable is missing", () => {
    const status = buildSystemStatus({
      GOOGLE_OAUTH_CLIENT_SECRET: "sec",
      MEET_BOT_REFRESH_TOKEN: "tok",
      MEET_SCORER_USER_ID: "uid",
    });
    const meet = status.find((s) => s.id === "meet_auto_attendance");
    expect(meet?.level).toBe("partial");
    expect(meet?.missing).toEqual(["CRON_SECRET"]);
  });

  it("treats whitespace-only values as missing", () => {
    const status = buildSystemStatus({
      GOOGLE_OAUTH_CLIENT_SECRET: "sec",
      MEET_BOT_REFRESH_TOKEN: "tok",
      MEET_SCORER_USER_ID: "uid",
      CRON_SECRET: "   ",
    });
    const meet = status.find((s) => s.id === "meet_auto_attendance");
    expect(meet?.level).toBe("partial");
    expect(meet?.missing).toEqual(["CRON_SECRET"]);
  });

  it("reports email ok with usingDefault when only RESEND_API_KEY is set", () => {
    const status = buildSystemStatus({ RESEND_API_KEY: "re_123" });
    const email = status.find((s) => s.id === "email");
    expect(email?.level).toBe("ok");
    expect(email?.missing).toEqual([]);
    expect(email?.usingDefault).toEqual(["RESEND_FROM"]);
  });

  it("never exposes env values", () => {
    const status = buildSystemStatus(envWith(ALL_KEYS, "sk-SECRET-123"));
    expect(JSON.stringify(status)).not.toContain("SECRET");
  });

  it("isolates internal AI from public Gemini and ignores retired key", () => {
    const onlyPublic = buildSystemStatus({ GOOGLE_API_KEY: "ai-key" });
    const aiInternal = onlyPublic.find((s) => s.id === "ai_internal");
    const gemini = onlyPublic.find((s) => s.id === "gemini");
    expect(aiInternal?.level).toBe("missing");
    expect(aiInternal?.missing).toEqual(["GOOGLE_AI_INTERNAL_KEY"]);
    expect(gemini?.level).toBe("ok");

    // Retired Lovable key must no longer activate internal AI.
    const retiredKeyName = ["LOVABLE", "API", "KEY"].join("_");
    const withRetiredKey = buildSystemStatus({ [retiredKeyName]: "retired-key" });
    const aiInternalRetired = withRetiredKey.find((s) => s.id === "ai_internal");
    expect(aiInternalRetired?.level).toBe("missing");
    expect(aiInternalRetired?.missing).toEqual(["GOOGLE_AI_INTERNAL_KEY"]);
  });
});
