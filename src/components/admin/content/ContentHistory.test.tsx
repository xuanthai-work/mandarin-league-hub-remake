import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { domAnimation, LazyMotion } from "motion/react";
import { describe, expect, it, vi } from "vitest";
import { ContentHistory } from "./ContentHistory";

const mockRows = [
  {
    id: "log-1",
    created_at: "2026-12-16T07:00:00Z",
    content_key: "home",
    action: "publish",
    actor_name: "Nguyễn Văn A",
    old_data: { hero_lead: "Cũ" },
    new_data: { hero_lead: "Mới" },
  },
];

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => {
      const result = Promise.resolve({ data: mockRows, error: null });
      const chain = {
        select: () => chain,
        order: () => chain,
        limit: () => chain,
        in: () => result,
        then: result.then.bind(result),
      };
      return chain;
    },
  },
}));

function renderHistory(onRestore = vi.fn()) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <LazyMotion features={domAnimation} strict>
      <QueryClientProvider client={qc}>
        <ContentHistory onRestore={onRestore} />
      </QueryClientProvider>
    </LazyMotion>,
  );
  return { onRestore };
}

describe("ContentHistory", () => {
  it("opens AdminDrawer on row click, closes on Escape, and restores on button click", async () => {
    const { onRestore } = renderHistory();

    const actorCell = await screen.findByText("Nguyễn Văn A");
    fireEvent.click(actorCell);

    expect(await screen.findByRole("dialog", { name: "Chi tiết thay đổi" })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Chi tiết thay đổi" })).toBeNull();
    });

    fireEvent.click(screen.getByText("Nguyễn Văn A"));
    expect(await screen.findByRole("dialog", { name: "Chi tiết thay đổi" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Nạp bản này vào trình sửa" }));
    expect(onRestore).toHaveBeenCalledWith("home", mockRows[0]!.new_data);
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Chi tiết thay đổi" })).toBeNull();
    });
  });
});
