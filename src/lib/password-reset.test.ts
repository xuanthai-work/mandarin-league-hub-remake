import { describe, expect, it } from "vitest";
import { isResetSendFailure } from "./password-reset";

describe("isResetSendFailure", () => {
  it("returns false when there is no error", () => {
    expect(isResetSendFailure(null)).toBe(false);
  });

  it("returns false for 4xx client errors including 429 rate limits", () => {
    expect(isResetSendFailure({ status: 400 })).toBe(false);
    expect(isResetSendFailure({ status: 429 })).toBe(false);
  });

  it("returns true for 5xx server errors and network/unknown-status errors", () => {
    expect(isResetSendFailure({ status: 500 })).toBe(true);
    expect(isResetSendFailure({ status: 503 })).toBe(true);
    expect(isResetSendFailure({ status: 0 })).toBe(true);
    expect(isResetSendFailure({})).toBe(true);
  });
});
