import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  REMEMBER_KEY,
  createAuthStorage,
  getRememberLogin,
  setRememberLogin,
} from "./previewAuthStorage";

describe("previewAuthStorage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("writes to localStorage and reads it back when remember flag is absent", () => {
    const storage = createAuthStorage(window.localStorage, window.sessionStorage);
    storage.setItem("sb-token", "abc");

    expect(window.localStorage.getItem("sb-token")).toBe("abc");
    expect(window.sessionStorage.getItem("sb-token")).toBeNull();
    expect(storage.getItem("sb-token")).toBe("abc");
    expect(getRememberLogin()).toBe(true);
  });

  it("writes to sessionStorage and not localStorage when setRememberLogin(false)", () => {
    setRememberLogin(false);
    const storage = createAuthStorage(window.localStorage, window.sessionStorage);
    storage.setItem("sb-token", "xyz");

    expect(window.localStorage.getItem(REMEMBER_KEY)).toBe("0");
    expect(getRememberLogin()).toBe(false);
    expect(window.sessionStorage.getItem("sb-token")).toBe("xyz");
    expect(window.localStorage.getItem("sb-token")).toBeNull();
    expect(storage.getItem("sb-token")).toBe("xyz");
  });

  it("moves existing token between localStorage and sessionStorage when remember mode changes", () => {
    const storage = createAuthStorage(window.localStorage, window.sessionStorage);
    storage.setItem("sb-token", "v1");
    expect(window.localStorage.getItem("sb-token")).toBe("v1");

    setRememberLogin(false);
    storage.setItem("sb-token", "v2");
    expect(window.sessionStorage.getItem("sb-token")).toBe("v2");
    expect(window.localStorage.getItem("sb-token")).toBeNull();

    setRememberLogin(true);
    storage.setItem("sb-token", "v3");
    expect(window.localStorage.getItem("sb-token")).toBe("v3");
    expect(window.sessionStorage.getItem("sb-token")).toBeNull();
  });

  it("reads pre-existing localStorage token when sessionStorage is empty", () => {
    window.localStorage.setItem("sb-token", "legacy-token");
    const storage = createAuthStorage(window.localStorage, window.sessionStorage);

    expect(storage.getItem("sb-token")).toBe("legacy-token");
  });

  it("removeItem deletes token from both storages", () => {
    window.localStorage.setItem("sb-token", "in-local");
    window.sessionStorage.setItem("sb-token", "in-session");
    const storage = createAuthStorage(window.localStorage, window.sessionStorage);

    storage.removeItem("sb-token");

    expect(window.localStorage.getItem("sb-token")).toBeNull();
    expect(window.sessionStorage.getItem("sb-token")).toBeNull();
  });

  it("falls back to localStorage when session.setItem throws", () => {
    setRememberLogin(false);
    const throwingSession = {
      ...window.sessionStorage,
      getItem: (k: string) => window.sessionStorage.getItem(k),
      removeItem: (k: string) => window.sessionStorage.removeItem(k),
      setItem: vi.fn(() => {
        throw new Error("QuotaExceededError");
      }),
    } as unknown as Storage;

    const storage = createAuthStorage(window.localStorage, throwingSession);
    storage.setItem("sb-token", "fallback");

    expect(window.localStorage.getItem("sb-token")).toBe("fallback");
  });
});
