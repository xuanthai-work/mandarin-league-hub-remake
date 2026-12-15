import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { PendingMyTask } from "@/lib/pending-tasks-reminder";
import { PendingTasksDialog } from "./PendingTasksDialog";

const makeTask = (
  over: Partial<PendingMyTask> & Pick<PendingMyTask, "id" | "title">,
): PendingMyTask => ({
  status: "assigned",
  priority: "medium",
  due_on: "2026-12-20",
  points: 10,
  department: "tech",
  assigned_by_name: "Nguyễn An",
  review_note: "",
  created_at: "2026-12-15T10:00:00Z",
  ...over,
});

describe("PendingTasksDialog", () => {
  it("renders nothing when there are no pending tasks", () => {
    const { container } = render(
      <PendingTasksDialog open tasks={[]} onDismiss={() => {}} onGoToTasks={() => {}} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("shows both newly assigned and revision tasks with distinct labels and routes on click", () => {
    const onGoToTasks = vi.fn();
    const onDismiss = vi.fn();

    render(
      <PendingTasksDialog
        open
        tasks={[
          makeTask({ id: "t1", title: "Thiết kế poster tuyển sinh", status: "assigned" }),
          makeTask({
            id: "t2",
            title: "Cập nhật trang Giới thiệu",
            status: "revision",
            review_note: "Bổ sung số liệu học viên",
          }),
        ]}
        onDismiss={onDismiss}
        onGoToTasks={onGoToTasks}
      />,
    );

    expect(screen.getByText("Bạn có 2 nhiệm vụ cần tiếp nhận")).toBeInTheDocument();
    expect(screen.getByText("Mới giao")).toBeInTheDocument();
    expect(screen.getByText("Cần làm lại")).toBeInTheDocument();
    expect(screen.getByText("Góp ý: Bổ sung số liệu học viên")).toBeInTheDocument();

    // Clicking a task card inside the popup routes to /admin/tasks.
    fireEvent.click(screen.getByText("Thiết kế poster tuyển sinh"));
    expect(onGoToTasks).toHaveBeenCalledTimes(1);

    // Clicking the primary CTA button also routes to /admin/tasks.
    fireEvent.click(screen.getByRole("button", { name: /Đi tới trang Nhiệm vụ/ }));
    expect(onGoToTasks).toHaveBeenCalledTimes(2);

    // Clicking "Để sau" dismisses without routing.
    fireEvent.click(screen.getByRole("button", { name: "Để sau" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("adjusts the CTA label when the viewer is already on /admin/tasks", () => {
    render(
      <PendingTasksDialog
        open
        onTasksPage
        tasks={[makeTask({ id: "t1", title: "Viết bài truyền thông" })]}
        onDismiss={() => {}}
        onGoToTasks={() => {}}
      />,
    );

    expect(screen.getByRole("button", { name: /Xem nhiệm vụ ngay/ })).toBeInTheDocument();
  });
});
