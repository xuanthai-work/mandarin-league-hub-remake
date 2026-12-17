# TASK-GE-278: Header đăng nhập kính mờ, ảnh nền phủ lên dưới header

Ngày: 2026-12-17. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Header `/login` là nền trắng đặc ở cả 4 pha (bình minh, ngày, hoàng hôn, đêm), lạc tông với ảnh nền đổi theo giờ. User chọn kiểu kính mờ (không trong suốt hẳn) trên cả desktop và mobile, ảnh kéo lên phủ cả vùng header, mobile hiện nhiều phần ảnh hơn.

## Thay đổi

- `src/styles.css`: token `--tml-glass`, `--tml-glass-border`, `--tml-nav-text|sub|link|link-hover` theo từng pha (đêm chữ sáng); class `.tml-login-glass` (nền bán trong suốt 50%, `blur(14px) saturate(1.4)`, chuyển 2s); `.tml-login-stage { margin-top: -4rem }` để ảnh nằm sau header; ảnh mobile `calc(34svh + 4rem)` (min `calc(200px + 4rem)`); quy tắc `data-settled="false"` và `prefers-reduced-motion` áp dụng cho `.tml-login-glass`.
- `src/routes/login.tsx`: header dùng `tml-login-glass`, chữ header dùng token mới và `tml-login-fade`; stage desktop `md:pb-10 md:pt-[calc(2.5rem+4rem)]` và tagline `top-[calc(10%+3.6rem)]` để card và tagline giữ nguyên vị trí. Tab logo treo giữ nguyên.

## QA (Playwright, dev server)

- 1440×900 ngày và đêm: nhìn thấy ảnh mờ xuyên qua header, chữ đọc rõ (đêm chữ sáng); card và tagline đúng vị trí cũ.
- 360×740 hoàng hôn: header cao 64px, ảnh bắt đầu từ y=0, cao 315,6px (= 34svh + 4rem), không có khoảng hở, không tràn ngang. Tên "The Mandarin League" xuống 2 dòng ở 360 như trước task này (diff không đổi độ rộng).
- Chưa kiểm riêng: dawn, 1920×1080, 390×844, và chuyển pha trực tiếp lúc trang đang mở.
- Lưu ý nhỏ: link "Về website TML" nay đổi màu khi hover trong 2s (dùng chung `tml-login-fade`), trước đây 150ms.

## Verification gates (Dev chạy trên mã cuối)

- `pnpm exec tsc --noEmit`: 0 lỗi.
- `pnpm run lint`: 0 lỗi, 30 warning cũ ngoài phạm vi.
- `pnpm run test`: 83 file, 749 test pass.
