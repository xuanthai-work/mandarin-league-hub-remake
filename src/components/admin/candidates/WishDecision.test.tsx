import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DecisionTab } from "./CandidateDossierDrawer";
import { WishDecision } from "./WishDecision";
import type { CandidateApp, CandidateWish } from "./shared";

const { wishesMock, rpcMock, updateMock } = vi.hoisted(() => ({
  wishesMock: vi.fn<() => CandidateWish[]>(() => []),
  rpcMock: vi.fn(async () => ({ error: null })),
  updateMock: vi.fn(async (_patch: unknown) => ({ error: null })),
}));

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
      if (table === "candidate_applications") {
        return {
          update: (patch: unknown) => ({
            eq: () => updateMock(patch),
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
    rpc: rpcMock,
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
  beforeEach(() => {
    rpcMock.mockClear();
    updateMock.mockClear();
  });

  it("renders without tabs when there is 1 wish and disables save when clean", async () => {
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
      <WishDecision
        appId="app-1"
        appStatus="submitted"
        hasMember={false}
        message=""
        onSaved={vi.fn()}
      />,
    );

    expect(await screen.findByText(/NV1:/)).toBeInTheDocument();
    expect(screen.getByText(/Chức vụ: Thành viên/)).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(screen.queryByText(/Ghi chú nội bộ chung/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lưu thay đổi" })).toBeDisabled();
  });

  it("renders tabs when there are 2 wishes and saves all dirty wishes in rank order", async () => {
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

    const onSaved = vi.fn();
    renderWithQuery(
      <WishDecision
        appId="app-1"
        appStatus="reviewing"
        hasMember={false}
        message=""
        onSaved={onSaved}
      />,
    );

    const tabs = await screen.findAllByRole("tab");
    expect(tabs).toHaveLength(2);
    expect(screen.getByRole("tablist")).toBeInTheDocument();
    expect(tabs[0]).toHaveTextContent("Được chấp thuận · Thành viên");
    expect(tabs[1]).toHaveTextContent("Đang xem xét · Thành viên");
    expect(screen.queryByText(/Chức vụ:/)).not.toBeInTheDocument();

    const reasonInputs = screen.getAllByLabelText("Lý do (chỉ nội bộ)");
    fireEvent.change(reasonInputs[0]!, { target: { value: "Đạt yêu cầu" } });
    fireEvent.change(reasonInputs[1]!, { target: { value: "Chờ thêm" } });

    expect(screen.getByText("Sẽ lưu: NV1, NV2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    await waitFor(() => expect(rpcMock).toHaveBeenCalledTimes(2));
    expect(rpcMock).toHaveBeenNthCalledWith(1, "set_wish_status", {
      _app: "app-1",
      _rank: 1,
      _status: "approved",
      _note: "Đạt yêu cầu",
    });
    expect(rpcMock).toHaveBeenNthCalledWith(2, "set_wish_status", {
      _app: "app-1",
      _rank: 2,
      _status: "reviewing",
      _note: "Chờ thêm",
    });
    expect(updateMock).not.toHaveBeenCalled();
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it("saves only candidate_message without calling set_wish_status when only message changes", async () => {
    wishesMock.mockReturnValue([
      {
        application_id: "app-1",
        rank: 1,
        department: "academic",
        position: "Thành viên",
        status: "withdrawn",
        decided_at: null,
        decided_by: null,
      },
    ]);

    renderWithQuery(
      <WishDecision
        appId="app-1"
        appStatus="withdrawn"
        hasMember={false}
        message=""
        actions={<button type="button">Khôi phục hồ sơ</button>}
        onSaved={vi.fn()}
      />,
    );

    expect(await screen.findByText(/Hồ sơ đã rút/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Khôi phục hồ sơ" })).toBeInTheDocument();

    const msgInput = screen.getByLabelText("Lời nhắn gửi ứng viên (hiển thị khi tra cứu)");
    fireEvent.change(msgInput, { target: { value: "Hẹn gặp bạn đợt sau" } });
    expect(screen.getByText("Sẽ lưu: lời nhắn")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith({ candidate_message: "Hẹn gặp bạn đợt sau" }),
    );
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("ignores locked wish drafts when lockedReason becomes active and saves only message", async () => {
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
    ]);

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { rerender } = render(
      <QueryClientProvider client={qc}>
        <WishDecision
          appId="app-1"
          appStatus="approved"
          hasMember={false}
          message=""
          onSaved={vi.fn()}
        />
      </QueryClientProvider>,
    );

    const reasonInput = await screen.findByLabelText("Lý do (chỉ nội bộ)");
    fireEvent.change(reasonInput, { target: { value: "Nháp chưa lưu" } });
    expect(screen.getByText("Sẽ lưu: NV1")).toBeInTheDocument();

    rerender(
      <QueryClientProvider client={qc}>
        <WishDecision appId="app-1" appStatus="approved" hasMember message="" onSaved={vi.fn()} />
      </QueryClientProvider>,
    );

    expect(screen.queryByText(/Sẽ lưu:/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lưu thay đổi" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Lời nhắn gửi ứng viên (hiển thị khi tra cứu)"), {
      target: { value: "Chào mừng bạn" },
    });
    expect(screen.getByText("Sẽ lưu: lời nhắn")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith({ candidate_message: "Chào mừng bạn" }),
    );
    expect(rpcMock).not.toHaveBeenCalled();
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
