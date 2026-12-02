# TASK-GE-241-MEMBER-PASS-SAFARI-BLANK-AVATAR

- **Dev**: Gemini
- **Ngày**: 2026-12-02
- **Kết quả QA**: PASS (lần 1) — chưa kiểm được trên iOS Safari thật

## Bối cảnh & yêu cầu

Sau TASK-GE-239, thẻ tải trên iPhone có khung avatar trống. Nguyên nhân: GE-239 đổi "gọi `toPng` hai lần" (workaround Safari vẽ thiếu ảnh) thành "lượt hai chỉ chạy khi ảnh < 5000 ký tự", nên lượt hai không bao giờ chạy.

## Thay đổi theo file

- `src/routes/_authenticated/member.dashboard.tsx` (`downloadCard`): luôn chạy `toPng` hai lần và dùng kết quả lượt hai (lượt đầu làm nóng Safari); thêm `await nextFrame()` sau khi nhúng avatar data URL và trước khi chụp. Các hành vi của GE-239 giữ nguyên.

## Verification

- Dev: `tsc` 0 lỗi, `lint` 0 lỗi (29 warning cũ), `test` 592/592 pass. QA không chạy lại.
- QA đọc diff khớp đặc tả; Playwright Chromium: tải PNG thành công, không lỗi console, không hiện thông báo lỗi, nút mở khóa lại.
- Chưa kiểm trên iOS Safari: User thử lại trên iPhone. Nếu avatar vẫn trống thì cần hướng khác (vẽ avatar bằng canvas hoặc chụp phía server).
