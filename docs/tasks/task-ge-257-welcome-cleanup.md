# TASK-GE-257 — Dọn code trang `/welcome`

Ngày: 2026-12-16 · Kết quả: **PASS**

## Bối cảnh & yêu cầu

Đồng nghiệp (`thuhang2209`) làm mới lễ mở cổng ở `/welcome` trong commit `a53bf5e`, `0abbf1f` (cổng 3D, thư 3 trang, nhạc nền). User đã duyệt giao diện; yêu cầu quét lỗi, lỗ hổng và đưa cấu trúc về đúng chuẩn repo. Không thấy lỗ hổng hay bug chức năng. File nhạc giữ nguyên theo quyết định của User.

## Thay đổi

- `src/styles.css`: xóa khối CSS `.wc-*` của trang `/welcome` cũ.
- `src/styles/welcome.css` → `src/components/welcome/welcome.css`: chuyển cạnh component, bỏ biến, selector và keyframes không dùng.
- `src/routes/welcome.tsx`: nạp CSS bằng `?url` qua `head().links`, chỉ còn tải ở `/welcome`; `onClick={toggleSound}`.
- `src/components/welcome/WelcomeLetter.tsx`: link "Trang chủ" dùng `HomeLink`.

## Verification

- Dev: `tsc` 0 lỗi, `lint` 0 lỗi (30 warning cũ), `test` 729/729.
- QA: Playwright desktop 1280×800 và mobile 390×844: cổng, thư trang 3 hiển thị đúng; "Trang chủ" về `/`.
- QA: build thành công; manifest không còn gắn CSS welcome ở route gốc.
