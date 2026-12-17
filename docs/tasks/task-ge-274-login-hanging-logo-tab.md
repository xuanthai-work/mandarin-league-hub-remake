# TASK-GE-274: Tab logo treo ở thanh trên trang đăng nhập

Ngày: 2026-12-17. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Design muốn logo nằm trong một tab trắng treo từ góc trái thanh trên, vượt xuống đè lên ảnh nền, bo góc dưới, bóng đổ lệch phải và xuống dưới (hiệu ứng nổi 3D). Quyết định với User: dựng bằng CSS (`border-radius` + `box-shadow`), không dùng ảnh `box1.png` đè.

## Thay đổi

- `src/routes/login.tsx` (chỉ `<header>`): tab `absolute` (điện thoại 64×84px, từ `sm` 100×120px, bóng theo tông `#081E48`) chứa logo; "The Mandarin League" đậm và "Liên Đoàn Hán Ngữ" xếp hai dòng bên phải tab (dòng ssau chỉ hiện từ `sm`); "Về website TML" không xuống dòng, ẩn mũi tên dưới `sm`.

## QA

- Lần 1: FAIL, ở 390 và 360 thanh trên chật, "Về website TML" và tên rớt hai dòng.
- Lần 2: PASS. 1440×900: tab 100×120 đúng chỗ, bóng có (đo pixel); 390×844: tên và link đều một dòng; 360×640: link một dòng, tên hai dòng (cho phép); không tràn ngang.

## Verification gates (Dev chạy trên mã cuối)

- `pnpm exec tsc --noEmit`: 0 lỗi.
- `pnpm run lint`: 0 lỗi, 30 warning cũ.
- `pnpm run test`: 82 file, 743 test pass.
