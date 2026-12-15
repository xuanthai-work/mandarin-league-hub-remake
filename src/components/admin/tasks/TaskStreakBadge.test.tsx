import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TaskStreakBadge } from "./TaskStreakBadge";

describe("TaskStreakBadge", () => {
  it("renders nothing while loading or for leaders", () => {
    const { container: loadingEl } = render(
      <TaskStreakBadge streak={5} best={7} isLeader={false} loading />,
    );
    expect(loadingEl.innerHTML).toBe("");

    const { container: leaderEl } = render(<TaskStreakBadge streak={5} best={7} isLeader />);
    expect(leaderEl.innerHTML).toBe("");
  });

  it("shows only the flame icon without text before hovering", () => {
    const { container } = render(<TaskStreakBadge streak={5} best={8} isLeader={false} />);
    const trigger = screen.getByRole("button", { name: "Chuỗi hiện tại: 5 nhiệm vụ (+20%)" });
    expect(trigger).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeInTheDocument();
    expect(container.querySelector("svg text")).toBeNull();
    expect(screen.queryByText(/Chuỗi hiện tại: 5 nhiệm vụ/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Kỷ lục:/)).not.toBeInTheDocument();
  });

  it("reveals streak progress, record and tier ladder when opened", () => {
    render(<TaskStreakBadge streak={5} best={8} isLeader={false} />);
    const trigger = screen.getByRole("button", { name: "Chuỗi hiện tại: 5 nhiệm vụ (+20%)" });
    fireEvent.click(trigger);

    expect(screen.getByText("Chuỗi hiện tại: 5 nhiệm vụ")).toBeInTheDocument();
    expect(screen.getByText("+20%")).toBeInTheDocument();
    expect(screen.getByText(/Còn 2 nhiệm vụ đúng hạn để đạt \+30%\./)).toBeInTheDocument();
    expect(screen.getByText(/x8/)).toBeInTheDocument();
    expect(screen.getByText("3→+10% · 5→+20% · 7→+30% · ≥10→+50%")).toBeInTheDocument();
  });

  it("shows the +50% ceiling copy once the member reaches 10 tasks", () => {
    render(<TaskStreakBadge streak={12} best={12} isLeader={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Chuỗi hiện tại: 12 nhiệm vụ (+50%)" }));

    expect(screen.getByText("Chuỗi hiện tại: 12 nhiệm vụ")).toBeInTheDocument();
    expect(screen.getByText("+50%")).toBeInTheDocument();
    expect(screen.getByText(/Đã đạt trần tối đa \+50%\./)).toBeInTheDocument();
    expect(screen.queryByText(/Xem trước mốc lửa/)).not.toBeInTheDocument();
  });

  it("lets admins preview every flame milestone locally without changing real streak", () => {
    render(<TaskStreakBadge streak={0} best={0} isLeader={false} canPreview />);
    fireEvent.click(screen.getByRole("button", { name: "Chuỗi hiện tại: 0 nhiệm vụ (+0%)" }));

    expect(screen.getByText("Xem trước mốc lửa (chỉ Admin)")).toBeInTheDocument();
    fireEvent.click(screen.getByTitle("Xem trước chuỗi 10 (Siêu chuỗi · +50%)"));

    expect(screen.getByText("Chuỗi hiện tại: 10 nhiệm vụ")).toBeInTheDocument();
    expect(screen.getByText("Xem trước")).toBeInTheDocument();
    expect(screen.getByText(/Đã đạt trần tối đa \+50%\./)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Về chuỗi thật (0)" }));
    expect(screen.getByText("Chuỗi hiện tại: 0 nhiệm vụ")).toBeInTheDocument();
  });
});
