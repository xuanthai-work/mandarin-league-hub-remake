import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RecruitmentCountdownText } from "./RecruitmentCountdownText";

describe("RecruitmentCountdownText", () => {
  it("shows whole days, never clock units", () => {
    render(<RecruitmentCountdownText days={3} />);
    expect(screen.getByText("Còn 3 ngày nữa")).toBeInTheDocument();
    expect(screen.queryByText(/giờ|phút|giây/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/\d{2}:\d{2}/)).not.toBeInTheDocument();
  });

  it("uses the singular form for one day left", () => {
    render(<RecruitmentCountdownText days={1} />);
    expect(screen.getByText("Còn 1 ngày nữa")).toBeInTheDocument();
  });
});
