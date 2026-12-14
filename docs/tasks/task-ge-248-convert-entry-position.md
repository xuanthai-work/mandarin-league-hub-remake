# TASK-GE-248-CONVERT-ENTRY-POSITION

- **Dev**: Gemini
- **Ngày**: 2026-12-14
- **Kết quả QA**: PASS

## Bối cảnh & yêu cầu

User muốn thành viên thường Ban Nhân sự được đổi trạng thái và kết nạp ứng viên của mọi Ban. Đổi trạng thái chỉ cần tick `candidates.edit`, nhưng kết nạp còn bị luật cấp bậc chặn vì "Thành viên" là cấp thấp nhất.

## Thay đổi

- `src/lib/accounts.functions.ts`: `approveApplication` bỏ kiểm tra `canAssign` khi kết nạp vào "Thành viên"; vẫn yêu cầu `candidates.convert`, chức vụ khác vẫn theo cấp bậc.
- `src/components/admin/candidates/CandidateDossierDrawer.tsx`: chỉ hiện nút "Sửa Ban / Chức vụ" khi có `members.edit`.
- `AGENTS.md`: ghi quyết định mới.

Không có migration. Ma trận quyền mặc định không đổi: User tự tick `candidates.edit` và `candidates.convert` cho HR · Thành viên.

## Verification

- `pnpm exec tsc --noEmit`: 0 errors (Dev).
- `pnpm run lint`: 0 errors, 29 warnings cũ (Dev).
- `pnpm run test`: 72 file, 628 test pass (Dev).
- QA: Playwright trên dev server, mở hồ sơ đã kết nạp, tab "Xử lý & Kết nạp" hiển thị đúng, 0 lỗi console, tài khoản đủ quyền vẫn thấy nút sửa.
- Chưa thử trên app bằng tài khoản HR · Thành viên (kết nạp và ẩn nút); hai hành vi này kiểm qua code.
