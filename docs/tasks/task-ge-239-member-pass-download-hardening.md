# TASK-GE-239-MEMBER-PASS-DOWNLOAD-HARDENING

- **Dev**: Gemini
- **Ngày**: 2026-12-02
- **Kết quả QA**: PASS (lần 1)

## Bối cảnh & yêu cầu

Có người báo nút "Tải thẻ" ở Cổng thành viên không hoạt động. QA không tái hiện được trên Chromium desktop (file PNG tải đúng), nên nghi lỗi nằm ở điện thoại. Task làm nút bền hơn và để lỗi thật lộ ra: lỗi nằm trong `downloadCard` (lỗi bị nuốt, `toPng` chạy 2 lần, `navigator.share` sau nhiều bước chờ) và lỗi `cssRules` do link Google Fonts thiếu `crossOrigin`.

## Thay đổi theo file

- `src/routes/__root.tsx`: link stylesheet Google Fonts thêm `crossOrigin: "anonymous"`.
- `src/routes/_authenticated/member.dashboard.tsx`:
  - `downloadCard` chỉ chạy một lượt `toPng` (lượt hai chỉ khi ảnh quá nhỏ), log `console.error`/`console.warn`, fetch avatar có timeout 5 giây, toàn bộ nằm trong `try/finally`.
  - Thêm state `exporting`: nút bị khóa và hiện spinner `Loader2` khi đang xuất ảnh.
  - `navigator.share` lỗi khác `AbortError` rơi xuống overlay `savedImg`.
  - Dòng lỗi `err` chuyển xuống ngay dưới thanh dock, có `role="alert"`.

## Verification

- Dev: `tsc` 0 lỗi, `lint` 0 lỗi (29 warning cũ), `test` 589/589 pass. QA không chạy lại.
- QA Playwright trên dev server (tài khoản test):
  - Thẻ ngang và thẻ đứng tải đúng PNG; thẻ đang lật mặt sau vẫn tải và lật lại mặt sau.
  - Console không còn lỗi `cssRules`; `<link>` fonts có `crossOrigin="anonymous"`.
  - Giả lập iPhone với `navigator.share` ném `NotAllowedError`: có `console.warn` và overlay ảnh thẻ hiện ra.
  - Giả lập lỗi xuất ảnh: hiện "Không tải được thẻ, vui lòng thử lại." ngay dưới dock, `console.error` có chi tiết, nút mở khóa lại.
  - Nút khóa trong lúc xuất ảnh.
- Chưa kiểm trên iOS Safari/Android thật; User nên nhờ người báo lỗi thử lại.
