# TASK-GE-242-MEMBER-PASS-EXPORT-NO-PSEUDO-ARTIFACTS

- **Dev**: Gemini
- **Ngày**: 2026-12-02
- **Kết quả QA**: PASS (lần 1) — chưa kiểm được trên iOS Safari thật

## Bối cảnh & yêu cầu

Ảnh thẻ tải về xem trên iPhone có vệt xám lạ, viền vàng lệch sát avatar và vệt xám hình nửa vòng tròn (hạng Lãnh đạo, `data-tone="black"`); web và Chromium không có. Nghi ngờ: Safari không vẽ đúng `mask-composite`, `mix-blend-mode` của viền chạy (`::before`) và dải sáng (`::after`) trong SVG `foreignObject`, nên `conic-gradient` bị trải kín thẻ.

## Thay đổi theo file

- `src/styles.css`: trong lúc `.tml-pass.is-exporting`, `::before` và `::after` có `content: none !important` (html-to-image bỏ qua hẳn), kèm xóa background/mask/animation; tắt `mix-blend-mode` và `backdrop-filter` cho toàn bộ phần tử con. Gộp hai rule `is-exporting` cũ vào một khối.

## Verification

- Dev: `tsc` 0 lỗi, `lint` 0 lỗi (29 warning cũ), `test` 592/592 pass. QA không chạy lại.
- QA Playwright Chromium: với `data-tone` = `black` và `wine`, `getComputedStyle(el, "::before"/"::after").content` là `"\"\""` bình thường, `none` khi có `is-exporting`, trở lại `"\"\""` khi gỡ; hiệu ứng viền chạy (`beam-spin`) vẫn còn ngoài lúc xuất ảnh. Tải thẻ với tone `black` ra PNG sạch, không lỗi console.
- Chưa kiểm trên iOS Safari: User thử lại trên iPhone. Nếu vẫn còn vệt thì cần hướng khác (vẽ bằng canvas hoặc chụp phía server).
