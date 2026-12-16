import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GlobalLoadingScreen } from "./GlobalLoadingScreen";

let routerLoading = false;

vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({
    select,
  }: {
    select: (s: { status: string; isLoading: boolean }) => boolean;
  }) => select({ status: routerLoading ? "pending" : "idle", isLoading: routerLoading }),
}));

describe("GlobalLoadingScreen", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    routerLoading = false;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("hides topbar before 250ms, shows topbar at 250ms, and shows overlay at 500ms", () => {
    routerLoading = true;
    const { container } = render(<GlobalLoadingScreen />);

    expect(container.querySelector(".tml-topbar")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(249);
    });
    expect(container.querySelector(".tml-topbar")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(container.querySelector(".tml-topbar")).not.toBeNull();
    expect(screen.queryByRole("status")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(container.querySelector(".tml-topbar")).not.toBeNull();
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("never shows topbar if loading finishes before 250ms", () => {
    routerLoading = true;
    const { container, rerender } = render(<GlobalLoadingScreen />);

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(container.querySelector(".tml-topbar")).toBeNull();

    routerLoading = false;
    rerender(<GlobalLoadingScreen />);

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(container.querySelector(".tml-topbar")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("hides both topbar and overlay when loading finishes after they appeared", () => {
    routerLoading = true;
    const { container, rerender } = render(<GlobalLoadingScreen />);

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(container.querySelector(".tml-topbar")).not.toBeNull();
    expect(screen.getByRole("status")).toBeInTheDocument();

    routerLoading = false;
    rerender(<GlobalLoadingScreen />);

    expect(container.querySelector(".tml-topbar")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
