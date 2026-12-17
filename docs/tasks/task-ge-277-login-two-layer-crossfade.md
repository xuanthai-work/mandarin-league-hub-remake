# TASK-GE-277: Cross-fade nền đăng nhập chỉ giữa hai ảnh

Ngày: 2026-12-17. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Nền `/login` có 4 lớp ảnh và hiện lớp `i` khi `i <= phaseIndex`. Khi đổi pha phải lùi nhiều lớp (đêm → bình minh lúc 05:00) thì nhiều lớp mờ đi cùng lúc (đo được `[1, 0.58, 0.58, 0.58]`), ảnh pha trộn hoàng hôn và ban ngày. Yêu cầu: mọi lần đổi pha chỉ cross-fade ảnh cũ và ảnh mới.

## Thay đổi

- `src/routes/login.tsx`: bỏ `phaseIndex`; trạng thái `{ current, previous }`. Ảnh mới là `current` (`z-index` 2, độ mờ 0 → 1 nhờ transition có sẵn), ảnh cũ là `previous` (`z-index` 1, độ mờ 1) giữ bên dưới, bỏ sau 2,1s khi đã bị che kín; các lớp khác độ mờ 0. Ảnh của `current` và `previous` luôn được tải.

## QA

- Đồng hồ giả lập qua 05:00, 06:30, 17:30, 19:00 (1440×900): mỗi lần đổi pha ảnh mới mờ dần lên trên ảnh cũ (ví dụ đêm → bình minh `[0,0,0,1]` → `[0.82,0,0,1]` → `[1,0,0,0.28]`); không còn trạng thái nhiều lớp cùng mờ; lớp cũ về 0 khi đã bị che.
- Tải đầu ở 4 pha (`?theme=`, 390×844): chỉ lớp của pha đó có độ mờ 1 ngay từ 250ms, không nháy ảnh khác; không lỗi console.

## Verification gates (Dev chạy trên mã cuối)

- `pnpm exec tsc --noEmit`: 0 lỗi.
- `pnpm run lint`: 0 lỗi, 30 warning cũ.
- `pnpm run test`: 83 file, 749 test pass.
