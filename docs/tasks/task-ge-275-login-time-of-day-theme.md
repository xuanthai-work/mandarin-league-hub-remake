# TASK-GE-275: Nền đăng nhập đổi theo giờ trong ngày

Ngày: 2026-12-17. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Design gửi bộ ảnh nền ngày / hoàng hôn / đêm (`TML-Time-2K`). Yêu cầu: `/login` đổi ảnh theo giờ (06:30–17:30 ngày, 17:30–19:00 hoàng hôn, 19:00–06:30 đêm), chuyển giữa các pha bằng fade mượt. User chọn tính theo **giờ đồng hồ local của thiết bị** (không đọc vị trí). Đọc vị trí để lấy mặt trời mọc/lặn thật để lại làm task riêng nếu cần.

## Thay đổi

- `src/lib/time-of-day.ts` (mới): `DayPhase`, `DAY_PHASES`, `dayPhaseAt(date)`, `msUntilNextPhase(date)` (dựng ranh giới bằng lịch local, đúng cả ngày đổi giờ mùa hè).
- `src/lib/time-of-day.test.ts` (mới): test các ranh giới và thời gian tới pha kế tiếp.
- `src/lib/use-day-phase.ts` (mới): hook `useDayPhase()`; `phase` null tới khi mount (an toàn hydration), timer tới ranh giới kế tiếp, `visibilitychange`, `?theme=day|sunset|night` ép pha, `settled` để lần đặt pha đầu không chạy transition.
- `src/routes/login.tsx`: 3 lớp ảnh xếp chồng (lớp `i` hiện khi `i <= phaseIndex`, nên không có lúc nền trống), chỉ ảnh của pha hiện tại tải ngay, hai ảnh còn lại tải sau 1,5 giây; màu tagline và chân trang theo pha.
- `src/styles.css`: lớp ảnh, fade 2s (0,3s khi giảm chuyển động), biến màu theo pha (`sunset` nền `#fff3e6`, `night` nền `#0a1a3d`, chữ sáng), `.tml-login-fade`.
- `public/login-bg-sunset.jpg`, `public/login-bg-night.jpg` (mới, sao chép nguyên byte).
- `AGENTS.md`: thêm dòng quyết định.

## QA

- Lần 1: FAIL. Ở pha tối lần tải đầu, nền trang và chữ trôi từ màu ban ngày sang màu đêm trong ~2s; thanh trên ở 390 dính chữ.
- Lần 2: PASS. `?theme=day|sunset|night` đúng ảnh và màu ở 1440 và 390, không lỗi console. Ở `?theme=night` nền và chữ đúng màu đêm ngay từ lần đo đầu. Đồng hồ giả lập qua 17:30 và 19:00: lớp ảnh đi 0 → 0,35 → 1, chữ đổi dần cùng nhịp. Khoảng cách tên và link ở 390 là 12px.
- Chưa kiểm: pha hoàng hôn và ban ngày trên điện thoại thật; tải lần đầu trên mạng chậm.

## Verification gates (Dev chạy trên mã cuối)

- `pnpm exec tsc --noEmit`: 0 lỗi.
- `pnpm run lint`: 0 lỗi, 30 warning cũ.
- `pnpm run test`: 83 file, 748 test pass.
