# TASK-GE-276: Thêm cảnh bình minh cho nền đăng nhập

Ngày: 2026-12-17. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Design gửi thêm ảnh bình minh (`TML-4-Scenes-2K/logindawn.jpg`). Thêm pha thứ 4 vào nền `/login` theo giờ local: bình minh 05:00–06:30, ban ngày 06:30–17:30, hoàng hôn 17:30–19:00, ban đêm 19:00–05:00.

## Thay đổi

- `src/lib/time-of-day.ts`: `DayPhase` thêm `dawn`, `DAY_PHASES = [dawn, day, sunset, night]`, ranh giới 05:00; `msUntilNextPhase` có 05:00 và 05:00 hôm sau.
- `src/lib/time-of-day.test.ts`: test theo bảng giờ mới.
- `src/lib/use-day-phase.ts`: `?theme=dawn` hợp lệ.
- `src/routes/login.tsx`: `LOGIN_ART` có 4 lớp theo thứ tự pha.
- `src/styles.css`: `data-phase="dawn"` nền trang điện thoại `#f1efff`; chữ giữ màu như ban ngày.
- `public/login-bg-dawn.jpg` (mới, đúng byte `logindawn.jpg`).
- `AGENTS.md`: sửa dòng về ảnh nền `/login`.

## QA

- `?theme=dawn` ở 1440 và 390: đúng ảnh, chữ xanh đậm đọc rõ, nền trang `#f1efff`, không tràn ngang. `day`, `sunset`, `night` vẫn đúng (độ mờ lớp [1,1,0,0], [1,1,1,0], [1,1,1,1]).
- Đồng hồ giả lập 04:59:30 → 05:00: đêm chuyển sang bình minh bằng fade (0,58 giữa chừng); không lỗi console.
- Giới hạn đã biết: lúc đêm → bình minh, ba lớp phía trên cùng mờ đi nên giữa chừng ảnh pha lẫn hoàng hôn và ban ngày; xử lý ở task sau (GE-277).

## Verification gates (Dev chạy trên mã cuối)

- `pnpm exec tsc --noEmit`: 0 lỗi.
- `pnpm run lint`: 0 lỗi, 30 warning cũ.
- `pnpm run test`: 83 file, 749 test pass.
