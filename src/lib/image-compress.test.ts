import { describe, expect, it } from "vitest";
import { compressImage, fitWithin } from "./image-compress";

describe("fitWithin", () => {
  it("scales down landscape image to maxEdge preserving aspect ratio", () => {
    expect(fitWithin(3200, 1600, 1600)).toEqual({ width: 1600, height: 800 });
  });

  it("scales down portrait image to maxEdge preserving aspect ratio", () => {
    expect(fitWithin(1500, 3000, 1200)).toEqual({ width: 600, height: 1200 });
  });

  it("never upscales images smaller than maxEdge", () => {
    expect(fitWithin(800, 500, 1200)).toEqual({ width: 800, height: 500 });
    expect(fitWithin(600, 600, 600)).toEqual({ width: 600, height: 600 });
  });

  it("rounds dimensions to integers and clamps to at least 1px", () => {
    expect(fitWithin(4000, 1, 600)).toEqual({ width: 600, height: 1 });
    expect(fitWithin(1000, 333, 600)).toEqual({ width: 600, height: 200 });
  });
});

describe("compressImage", () => {
  it("returns the exact original File for image/svg+xml", async () => {
    const svg = new File(['<svg xmlns="http://www.w3.org/2000/svg"></svg>'], "logo.svg", {
      type: "image/svg+xml",
    });
    const out = await compressImage(svg, { maxEdge: 600 });
    expect(out).toBe(svg);
  });
});
