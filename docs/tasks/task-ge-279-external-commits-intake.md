# TASK-GE-279-EXTERNAL-COMMITS-INTAKE

Tiếp nhận và nghiệm thu 3 commit của cộng tác viên `son21094` đẩy thẳng lên `dev` ngày 2026-12-18, ngoài quy trình slot.

## Thay đổi

| Commit    | Nội dung                                                                                                                                                                   |
| :-------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fdc62af` | Thẻ thành viên: nhãn cấp bậc nằm một dòng, ẩn `.badge-sheen` / `.badge-aura` khi xuất ảnh (`member.dashboard.tsx`, `styles.css`)                                          |
| `8a99ef3` | Mốc cấp bậc đổi từ 0/51/101/151/201/351/401 thành 0/100/200/350/500/700/1000 (`points.ts`, `TierBadge.tsx`, test)                                                         |
| `eaea6b4` | Chấm đỏ việc chờ trên sidebar admin (`useAdminNavBadges.ts`, `admin.tsx`, `admin-nav.ts`), tách `pending-tasks-query.ts`, làm mới `nav-badge` sau các thao tác xử lý việc |

## Quyết định của User

Mốc điểm mới làm một số thành viên tụt bậc (ví dụ 400 điểm: "Ưu tú" thành "Nòng cốt"). User đã duyệt, chấp nhận tụt bậc.

## Ghi chú hồ sơ

- Commit `fdc62af` ghi `TASK-GE-255`, trùng với task chuỗi (`task-ge-255-task-streak-cleanup.md`, commit `a8a7b03`). Mã đúng để tra cứu là `TASK-GE-279`; thân commit còn sót dòng `# Conflicts:`. Không viết lại lịch sử đã push.

## Kết quả kiểm tra (trên `eaea6b4`)

- `pnpm exec tsc --noEmit`: 0 lỗi.
- `pnpm run lint`: 0 lỗi, 30 warnings.
- `pnpm run test`: 83 file, 751 test pass.
- Không có migration mới.
- Chưa kiểm giao diện bằng mắt (cần đăng nhập).

## Việc theo sau

`TASK-GE-280`: chấm đỏ chỉ hiện cho người có quyền xử lý, xóa quy tắc CSS thừa.
