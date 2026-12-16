import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Skeleton } from "./skeleton";

describe("Skeleton", () => {
  it("uses tml-skeleton instead of animate-pulse and preserves custom className", () => {
    const { container } = render(<Skeleton className="h-6 w-24" />);
    const el = container.firstElementChild as HTMLElement;
    const cls = el.className.split(/\s+/);
    expect(cls).toContain("tml-skeleton");
    expect(cls).not.toContain("animate-pulse");
    expect(cls).toContain("h-6");
    expect(cls).toContain("w-24");
  });
});
