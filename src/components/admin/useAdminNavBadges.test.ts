import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAdminNavBadges } from "./useAdminNavBadges";
import type { MyPermissions } from "@/lib/permission-catalog";

interface QueryLog {
  table: string;
  filters: Array<[string, ...unknown[]]>;
}

const { queryLogs, fromMock, getSessionMock } = vi.hoisted(() => {
  const queryLogs: QueryLog[] = [];
  const getSessionMock = vi.fn(async () => ({
    data: { session: { user: { id: "user-1" } } },
  }));

  const fromMock = vi.fn((table: string) => {
    const log: QueryLog = { table, filters: [] };
    queryLogs.push(log);

    const result = { count: 3, data: [], error: null };
    const builder: Record<string, unknown> = {
      select: vi.fn(() => builder),
      eq: vi.fn((...args: unknown[]) => {
        log.filters.push(["eq", ...args]);
        return builder;
      }),
      neq: vi.fn((...args: unknown[]) => {
        log.filters.push(["neq", ...args]);
        return builder;
      }),
      in: vi.fn((...args: unknown[]) => {
        log.filters.push(["in", ...args]);
        return builder;
      }),
      order: vi.fn(() => builder),
      then: (resolve: (v: typeof result) => unknown) => Promise.resolve(result).then(resolve),
    };
    return builder;
  });

  return { queryLogs, fromMock, getSessionMock };
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: fromMock,
    auth: { getSession: getSessionMock },
  },
}));

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
}

describe("useAdminNavBadges", () => {
  beforeEach(() => {
    queryLogs.length = 0;
    fromMock.mockClear();
    getSessionMock.mockClear();
  });

  it("does not query course_enrollments when user only has courses.view", async () => {
    const perms: MyPermissions = { isAdmin: false, actions: { "courses.view": "all" } };
    const { result } = renderHook(
      () => useAdminNavBadges({ allowed: ["courses"], perms, memberId: "m1" }),
      { wrapper: makeWrapper() },
    );

    await waitFor(() => expect(result.current).toEqual({}));
    expect(queryLogs.some((q) => q.table === "course_enrollments")).toBe(false);
    expect(result.current.courses).toBeUndefined();
  });

  it("returns courses badge count when user has courses.edit", async () => {
    const perms: MyPermissions = { isAdmin: false, actions: { "courses.edit": "all" } };
    const { result } = renderHook(
      () => useAdminNavBadges({ allowed: ["courses"], perms, memberId: "m1" }),
      { wrapper: makeWrapper() },
    );

    await waitFor(() => expect(result.current.courses).toBe(3));
    expect(queryLogs.some((q) => q.table === "course_enrollments")).toBe(true);
  });

  it("queries candidate_applications only with candidates.edit, not candidates.view", async () => {
    const viewOnly: MyPermissions = { isAdmin: false, actions: { "candidates.view": "own" } };
    const { result: viewResult } = renderHook(
      () => useAdminNavBadges({ allowed: ["candidates"], perms: viewOnly, memberId: "m1" }),
      { wrapper: makeWrapper() },
    );

    await waitFor(() => expect(viewResult.current).toEqual({}));
    expect(queryLogs.some((q) => q.table === "candidate_applications")).toBe(false);

    const canEdit: MyPermissions = { isAdmin: false, actions: { "candidates.edit": "all" } };
    const { result: editResult } = renderHook(
      () => useAdminNavBadges({ allowed: ["candidates"], perms: canEdit, memberId: "m1" }),
      { wrapper: makeWrapper() },
    );

    await waitFor(() => expect(editResult.current.candidates).toBe(3));
    expect(queryLogs.some((q) => q.table === "candidate_applications")).toBe(true);
  });

  it("excludes self-assigned tasks when non-admin with tasks.edit checks submitted tasks", async () => {
    const perms: MyPermissions = { isAdmin: false, actions: { "tasks.edit": "own" } };
    const { result } = renderHook(
      () => useAdminNavBadges({ allowed: ["tasks"], perms, memberId: "m1" }),
      { wrapper: makeWrapper() },
    );

    await waitFor(() => expect(result.current.tasks).toBe(3));
    const reviewQuery = queryLogs.find(
      (q) =>
        q.table === "tasks" &&
        q.filters.some(([op, col, val]) => op === "eq" && col === "status" && val === "submitted"),
    );
    expect(reviewQuery).toBeDefined();
    expect(reviewQuery?.filters).toContainEqual(["eq", "created_by", "user-1"]);
    expect(reviewQuery?.filters).toContainEqual(["neq", "assignee_id", "m1"]);
  });
});
