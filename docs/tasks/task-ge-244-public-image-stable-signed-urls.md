# TASK-GE-244-PUBLIC-IMAGE-STABLE-SIGNED-URLS

- **Dev**: Gemini
- **Ngày**: 2026-12-02
- **Kết quả QA**: PASS (lần 1)

## Bối cảnh & yêu cầu

Ngày 28/11 project Supabase prod có 2,079 GB Storage egress trong khi toàn bộ Storage chỉ khoảng 12 MB (ảnh bìa tin PNG 2,3 MB là tệp lớn nhất). `signPublicImages` ký lại link ảnh công khai mỗi lượt tải trang, token đổi mỗi lần nên trình duyệt/CDN không dùng lại ảnh. Task làm link ổn định giữa các lượt tải (khoảng 18 giờ). Nén ảnh upload là TASK-GE-243.

## Thay đổi theo file

- `src/lib/public-images.functions.ts`: thêm cache module-level dùng `createSignedUrlCache` (link sống 24 giờ, ký lại khi còn dưới 6 giờ, khóa `${bucket}/${path}`, xóa toàn bộ khi vượt 1000 mục) qua hàm `signWithCache`. Bước kiểm tra quyền công khai bằng DB (hoạt động published/cancelled, tin published, đối tác active, chưa xóa mềm) vẫn chạy mỗi lần và không cache. `signImages` (ký bản nháp bằng quyền người gọi) không đổi.
- `src/lib/public-images.functions.test.ts` (mới, 3 test): tái dùng URL, cô lập hai bucket cùng tên file, danh sách rỗng không gọi ký.

## Verification

- Dev: `tsc` 0 lỗi, `lint` 0 lỗi (29 warning cũ), `test` 600/600 pass. QA không chạy lại.
- QA đọc diff khớp đặc tả; không kiểm end-to-end với Storage thật (không ghi DB). Cache nằm trong bộ nhớ từng instance serverless nên trên Vercel mỗi instance có thể ký một lần trong cửa sổ sống của nó.
- Việc cần làm ngoài code: upload lại ảnh bìa tin PNG 2,3 MB để thành WebP nhẹ; theo dõi egress sau khi lên prod; avatar (46 tệp, 7 MB, ký ở client) chưa xử lý.
