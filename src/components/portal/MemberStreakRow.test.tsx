import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MemberStreakRow } from "./MemberStreakRow";

describe("MemberStreakRow", () => {
  it("shows the streak count, bonus percentage, record and next milestone hint", () => {
    render(<MemberStreakRow streak={4} best={6} />);

    expect(screen.getByText("Chuỗi nhiệm vụ: 4")).toBeInTheDocument();
    expect(screen.getByText("+10%")).toBeInTheDocument();
    expect(screen.getByText("Còn 1 nhiệm vụ đúng hạn để đạt +20%")).toBeInTheDocument();
    expect(screen.getByText(/x6/)).toBeInTheDocument();
  });

  it("shows the ceiling copy once the member reaches the top tier", () => {
    render(<MemberStreakRow streak={10} best={12} />);

    expect(screen.getByText("Chuỗi nhiệm vụ: 10")).toBeInTheDocument();
    expect(screen.getByText("+50%")).toBeInTheDocument();
    expect(screen.getByText("Đã đạt trần tối đa +50%")).toBeInTheDocument();
    expect(screen.getByText(/x12/)).toBeInTheDocument();
  });
});
