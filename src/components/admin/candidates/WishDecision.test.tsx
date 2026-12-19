import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DecisionTab } from "./CandidateDossierDrawer";
import { WishDecision } from "./WishDecision";
import type { CandidateApp, CandidateWish } from "./shared";

const wishesMock = vi.fn<() => CandidateWish[]>(() => []);

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      if (table === "application_wishes") {
        return {
          select: () => ({
            eq: () => ({
              order: async () => ({ data: wishesMock(), error: null }),
            }),
          }),
        };
      }
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
      };
    },
    rpc: vi.fn(),
  },
}));

vi.mock("@/lib/accounts.functions", () => ({
  approveApplication: vi.fn(),
}));

vi.mock("@/lib/recruitment.functions", () => ({
  analyzeApplication: vi.fn(),
}));

vi.mock("@/routes/_authenticated/admin", () => ({
  useAdminAccess: () => ({ data: { perms: { isAdmin: false, actions: {} } } }),
}));

vi.mock("@tanstack/react-start", () => ({
  useServerFn: () => vi.fn(),
}));

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

const baseApp: CandidateApp = {
  id: "app-1",
  code: "APP-001",
  full_name: "Nguyễn Văn A",
  email: "a@example.com",
  phone: "0901234567",
  date_of_birth: "2000-01-01",
  organization: "TML",
  facebook_url: "",
  chinese_level: "HSK 4",
  hsk_level: "HSK 4",
  status: "reviewing",
  created_at: "2026-11-01T08:00:00Z",
  cv_path: null,
  admin_note: "",
  ai_summary: null,
  answers: {},
  candidate_message: "",
  intro: "",
  period_id: "period-1",
  choices: [],
};

describe("WishDecision", () => {
  it("renders without tabs when there is 1 wish", async () => {
    wishesMock.mockReturnValue([
      {
        application_id: "app-1",
        rank: 1,
        department: "academic",
        position: "Thành viên",
        status: "submitted",
        decided_at: null,
        decided_by: null,
      },
    ]);

    renderWithQuery(
      <WishDecision appId="app-1" appStatus="submitted" hasMember={false} onSaved={vi.fn()} />,
    );

    expect(await screen.findByText(/NV1:/)).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  it("renders tabs when there are 2 wishes", async () => {
    wishesMock.mockReturnValue([
      {
        application_id: "app-1",
        rank: 1,
        department: "academic",
        position: "Thành viên",
        status: "approved",
        decided_at: null,
        decided_by: null,
      },
      {
        application_id: "app-1",
        rank: 2,
        department: "comms",
        position: "Thành viên",
        status: "reviewing",
        decided_at: null,
        decided_by: null,
      },
    ]);

    renderWithQuery(
      <WishDecision appId="app-1" appStatus="reviewing" hasMember={false} onSaved={vi.fn()} />,
    );

    const tabs = await screen.findAllByRole("tab");
    expect(tabs).toHaveLength(2);
    expect(screen.getByRole("tablist")).toBeInTheDocument();
  });
});

describe("DecisionTab admission visibility", () => {
  it("hides admission block when application status is not approved", async () => {
    wishesMock.mockReturnValue([
      {
        application_id: "app-1",
        rank: 1,
        department: "academic",
        position: "Thành viên",
        status: "approved",
        decided_at: null,
        decided_by: null,
      },
      {
        application_id: "app-1",
        rank: 2,
        department: "comms",
        position: "Thành viên",
        status: "reviewing",
        decided_at: null,
        decided_by: null,
      },
    ]);

    renderWithQuery(<DecisionTab app={baseApp} canConvert onSaved={vi.fn()} />);

    expect(
      await screen.findByText(
        "Phần kết nạp hiện khi mọi nguyện vọng đã có kết quả và có ít nhất một nguyện vọng được chấp thuận.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Kết nạp thành viên")).not.toBeInTheDocument();
  });

  it("shows admission block when application status is approved", async () => {
    wishesMock.mockReturnValue([
      {
        application_id: "app-1",
        rank: 1,
        department: "academic",
        position: "Thành viên",
        status: "approved",
        decided_at: null,
        decided_by: null,
      },
      {
        application_id: "app-1",
        rank: 2,
        department: "comms",
        position: "Thành viên",
        status: "rejected",
        decided_at: null,
        decided_by: null,
      },
    ]);

    renderWithQuery(
      <DecisionTab app={{ ...baseApp, status: "approved" }} canConvert onSaved={vi.fn()} />,
    );

    expect(await screen.findByText("Kết nạp thành viên")).toBeInTheDocument();
  });
});
