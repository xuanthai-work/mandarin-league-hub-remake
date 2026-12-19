# TASK-GE-286-DOSSIER-SEGMENTED-TABS

Ngày: 2026-12-19 · Dev: Gemini · Kết quả: **PASS** (3 vòng, hai vòng sau do User bổ sung yêu cầu)

## Bối cảnh & Yêu cầu

Tab gạch chân của GE-284 xếp 2×2 trên mobile nhìn rời rạc. User chọn thanh phân đoạn một hàng, sau đó yêu cầu bỏ đường kẻ, ẩn scrollbar (drawer giật khi đổi tab), thu gọn chiều cao và làm nền mờ.

## Thay đổi

- `src/components/admin/candidates/CandidateDossierDrawer.tsx`: thanh phân đoạn thấp, nền mờ, nhãn ngắn dưới `sm`, ẩn scrollbar.
- `src/components/admin/kit/AdminDrawer.tsx`: prop `headerDivider` (mặc định `true`), `false` thì header gọn và không kẻ.
- `src/components/admin/kit/AdminDrawer.test.tsx`: test `headerDivider`.

## Verification Gates

- Dev: `tsc` 0 lỗi; `lint` 0 lỗi, 31 warning cũ; `test` 86 file, 772 test pass.
- QA Playwright ở 1280 và 360px: dải tab 32px, ô trắng khớp tab, không scrollbar, đổi tab không xê dịch, drawer Thành viên vẫn có đường kẻ, không lỗi console.
