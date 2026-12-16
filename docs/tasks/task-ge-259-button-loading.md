# TASK-GE-259-BUTTON-LOADING

Ngày: 2026-12-16. Kết quả: **PASS** (vòng 2).

## Bối cảnh & yêu cầu

Mỗi màn tự ghép spinner vào nút một kiểu, nhiều nút khi đang lưu chỉ đổi chữ. Bước 2 trong đợt nâng cấp hiệu ứng.

## Thay đổi

- `src/components/ui/button.tsx`: prop `loading` (khóa nút, `aria-busy`, spinner thay chỗ icon); bỏ qua khi `asChild`. Test trong `button.test.tsx`.
- Các `<Button>` chạy tác vụ ở `src/components/admin/*`, `src/components/courses/*`, `AvatarCropDialog`, `VerificationLookup`, `library-access` và các trang `admin.*` chuyển sang `loading`, bỏ spinner tự ghép.
- `admin.members.tsx` (`MemberDrawer`): tách `busy` thành `"save" | "delete"` để nút lưu không quay khi đang xóa.
- `AGENTS.md`: thêm quy ước dùng `<Button loading>`.

## Verification

- Dev chạy: `tsc` 0 lỗi; `lint` 0 lỗi, 30 warnings cũ; `test` 732/732.
- QA trên dev server (chặn request ghi): nút "Cập nhật kết quả" và "Lưu thay đổi" hiện spinner, bị khóa, ẩn icon cũ, trở lại bình thường sau khi xong.
- QA vòng 2 kiểm qua diff.
