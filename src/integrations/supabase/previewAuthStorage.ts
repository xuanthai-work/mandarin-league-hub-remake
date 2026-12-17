/**
 * Storage for the Supabase browser client's auth session.
 *
 * Routes reads/writes between `localStorage` (when "remember me" is enabled,
 * default) and `sessionStorage` (when disabled via `REMEMBER_KEY === "0"`),
 * reading the flag on every write so token refreshes follow the user's choice.
 * During SSR there is no browser storage, so `undefined` lets Supabase fall
 * back to memory.
 */
export type PreviewAuthStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const REMEMBER_KEY = "tml-auth-remember";

function safeGet(store: Storage, key: string): string | null {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(store: Storage, key: string, value: string): boolean {
  try {
    store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(store: Storage, key: string): void {
  try {
    store.removeItem(key);
  } catch {
    // Ignore storage access errors (e.g. blocked third-party/private storage).
  }
}

export function createAuthStorage(local: Storage, session: Storage): PreviewAuthStorage {
  return {
    getItem(key) {
      return safeGet(session, key) ?? safeGet(local, key);
    },
    setItem(key, value) {
      if (safeGet(local, REMEMBER_KEY) !== "0") {
        safeSet(local, key, value);
        safeRemove(session, key);
        return;
      }
      if (safeSet(session, key, value)) {
        safeRemove(local, key);
      } else {
        safeSet(local, key, value);
      }
    },
    removeItem(key) {
      safeRemove(session, key);
      safeRemove(local, key);
    },
  };
}

export function setRememberLogin(remember: boolean): void {
  if (typeof window === "undefined") return;
  if (remember) {
    safeRemove(window.localStorage, REMEMBER_KEY);
  } else {
    safeSet(window.localStorage, REMEMBER_KEY, "0");
  }
}

export function getRememberLogin(): boolean {
  if (typeof window === "undefined") return true;
  return safeGet(window.localStorage, REMEMBER_KEY) !== "0";
}

export function browserAuthStorage(): PreviewAuthStorage | undefined {
  if (typeof window === "undefined") return undefined;
  return createAuthStorage(window.localStorage, window.sessionStorage);
}
