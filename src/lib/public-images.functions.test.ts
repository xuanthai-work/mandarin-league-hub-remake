import { describe, expect, it, vi } from "vitest";
import { signWithCache } from "./public-images.functions";

describe("signWithCache", () => {
  it("reuses cached URLs on subsequent calls without re-signing", async () => {
    const signBatch = vi.fn(async (paths: string[]) =>
      paths.map((p) => ({ path: p, signedUrl: `https://cdn.test/${p}?token=1` })),
    );
    const now = 1_000_000;

    const first = await signWithCache("news-covers", ["a.webp"], signBatch, now);
    const second = await signWithCache("news-covers", ["a.webp"], signBatch, now + 60_000);

    expect(first).toEqual({ "a.webp": "https://cdn.test/a.webp?token=1" });
    expect(second).toEqual(first);
    expect(signBatch).toHaveBeenCalledTimes(1);
  });

  it("isolates cached URLs across different buckets with the same path", async () => {
    const signBatch = vi.fn(async (paths: string[]) =>
      paths.map((p) => ({ path: p, signedUrl: `https://cdn.test/${Math.random()}/${p}` })),
    );
    const now = 2_000_000;

    const news = await signWithCache("news-covers", ["shared.webp"], signBatch, now);
    const partner = await signWithCache("partner-logos", ["shared.webp"], signBatch, now);

    expect(news["shared.webp"]).toBeTruthy();
    expect(partner["shared.webp"]).toBeTruthy();
    expect(news["shared.webp"]).not.toBe(partner["shared.webp"]);
    expect(signBatch).toHaveBeenCalledTimes(2);
  });

  it("returns empty object without calling signBatch when allowed is empty", async () => {
    const signBatch = vi.fn(async () => []);
    expect(await signWithCache("activity-banners", [], signBatch)).toEqual({});
    expect(signBatch).not.toHaveBeenCalled();
  });
});
