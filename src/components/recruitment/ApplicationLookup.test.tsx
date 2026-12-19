import { forwardRef, useImperativeHandle } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApplicationLookup } from "./ApplicationLookup";
import type { LookupResult } from "@/lib/application-lookup.functions";

const { lookupMock, withdrawMock } = vi.hoisted(() => ({
  lookupMock: vi.fn(),
  withdrawMock: vi.fn(),
}));

vi.mock("@/lib/application-lookup.functions", () => ({
  lookupApplication: { __fn: "lookup" },
  withdrawApplication: { __fn: "withdraw" },
}));

vi.mock("@tanstack/react-start", () => ({
  useServerFn: (fn: { __fn?: string }) => (fn.__fn === "withdraw" ? withdrawMock : lookupMock),
}));

vi.mock("@/components/Recaptcha", () => ({
  Recaptcha: forwardRef<{ reset: () => void }, { onChange: (token: string) => void }>(
    function MockRecaptcha({ onChange }, ref) {
      useImperativeHandle(ref, () => ({
        reset: () => onChange(""),
      }));
      return (
        <button type="button" onClick={() => onChange("mock-captcha-token")}>
          Verify Captcha
        </button>
      );
    },
  ),
}));

function makeResult(code: string, status: string): LookupResult {
  return {
    code,
    full_name: "Nguyễn Văn A",
    period: "Đợt 1",
    created_at: "2026-10-01T00:00:00Z",
    status,
    choices: [{ department: "Ban Truyền thông", position: "Thành viên" }],
    message: "",
  };
}

async function performLookup(results: LookupResult[]) {
  lookupMock.mockResolvedValueOnce({ ok: true, results });
  render(<ApplicationLookup />);
  fireEvent.change(screen.getByPlaceholderText("Nhập email hoặc mã hồ sơ"), {
    target: { value: "a@example.com" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Verify Captcha" }));
  fireEvent.click(screen.getByRole("button", { name: /Tra cứu hồ sơ/i }));
  await waitFor(() => expect(lookupMock).toHaveBeenCalledTimes(1));
}

describe("ApplicationLookup self-withdraw", () => {
  beforeEach(() => {
    lookupMock.mockReset();
    withdrawMock.mockReset();
  });

  it("shows withdraw button only for withdrawable statuses", async () => {
    await performLookup([
      makeResult("TML-APP-2026-000001", "submitted"),
      makeResult("TML-APP-2026-000002", "reviewing"),
      makeResult("TML-APP-2026-000003", "needs_info"),
      makeResult("TML-APP-2026-000004", "interview"),
      makeResult("TML-APP-2026-000005", "approved"),
      makeResult("TML-APP-2026-000006", "rejected"),
      makeResult("TML-APP-2026-000007", "withdrawn"),
    ]);

    expect(screen.getAllByRole("button", { name: "Rút đơn ứng tuyển" })).toHaveLength(4);
  });

  it("validates email, phone, and captcha before calling withdrawApplication", async () => {
    await performLookup([makeResult("TML-APP-2026-000001", "submitted")]);

    fireEvent.click(screen.getByRole("button", { name: "Rút đơn ứng tuyển" }));

    fireEvent.click(screen.getByRole("button", { name: "Xác nhận rút đơn" }));
    expect(withdrawMock).not.toHaveBeenCalled();
    expect(screen.getByText(/Vui lòng nhập đầy đủ email và số điện thoại/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email đã đăng ký"), {
      target: { value: "a@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Số điện thoại đã đăng ký"), {
      target: { value: "0912345678" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận rút đơn" }));
    expect(withdrawMock).not.toHaveBeenCalled();
    expect(screen.getByText(/Tôi không phải là người máy/i)).toBeInTheDocument();
  });

  it("calls withdrawApplication and updates card status to withdrawn on success", async () => {
    await performLookup([makeResult("TML-APP-2026-000001", "reviewing")]);

    fireEvent.click(screen.getByRole("button", { name: "Rút đơn ứng tuyển" }));
    fireEvent.change(screen.getByLabelText("Email đã đăng ký"), {
      target: { value: "a@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Số điện thoại đã đăng ký"), {
      target: { value: "0912345678" },
    });

    const captchaButtons = screen.getAllByRole("button", { name: "Verify Captcha" });
    fireEvent.click(captchaButtons[1]!);

    withdrawMock.mockResolvedValueOnce({ ok: true });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận rút đơn" }));

    await waitFor(() =>
      expect(withdrawMock).toHaveBeenCalledWith({
        data: {
          code: "TML-APP-2026-000001",
          email: "a@example.com",
          phone: "0912345678",
          captcha: "mock-captcha-token",
        },
      }),
    );

    expect(screen.getByText("Rút đơn")).toBeInTheDocument();
    expect(screen.getByText("Hồ sơ đã rút")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Rút đơn ứng tuyển" })).not.toBeInTheDocument();
  });
});
