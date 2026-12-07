# TASK-GE-245-SWITCH-DOMAIN-TO-COM

- **Dev**: Gemini (thực hiện trực tiếp theo yêu cầu người dùng)
- **Ngày**: 2026-12-07
- **Kết quả QA**: PASS (lần 1)

## Bối cảnh & yêu cầu

Chuyển đổi toàn bộ cấu hình tên miền, 3 cổng điều hướng (`main` / `join` / `member`), mã QR thẻ thành viên, link chào mừng ứng viên, SEO (`sitemap.xml`, `robots.txt`), tài liệu pháp lý, fallback TML AI và địa chỉ email (`noreply@`, `community@`, `hr@`) trong mã nguồn từ `themandarinleague.bond` sang `themandarinleague.com`. Hạ tầng DNS (`zonedns.vn`), Vercel (`www` 308 → apex), Google reCAPTCHA, Google Cloud OAuth & Branding và Supabase Auth đã cấu hình xong cho `.com`.

## Thay đổi theo file

- **Điều hướng cổng & test**: `src/lib/domain.ts`, `src/lib/domain.test.ts`, `src/lib/member-library.test.ts`.
- **Thẻ thành viên & tuyển dụng**: `src/routes/_authenticated/member.dashboard.tsx`, `src/components/admin/candidates/CandidateDossierDrawer.tsx` (dùng apex `https://themandarinleague.com`), `src/components/recruitment/ApplicationLookup.tsx`.
- **Email & server functions**: `src/lib/email-templates/send-email.ts`, `src/lib/email-templates/application-confirmation.tsx`, `src/lib/email-templates/course-email-layout.tsx`, `src/lib/activities.functions.ts`, `src/lib/courses.functions.ts`, `src/lib/recruitment.functions.ts`.
- **CMS default, liên hệ, pháp lý & TML AI**: `src/lib/site-content.ts`, `src/lib/site-content-fields.test.ts`, `src/lib/legal-docs.ts`, `src/routes/contact.tsx`, `src/lib/tml-ai-protocol.ts`, `src/lib/tml-ai.server.ts`, `src/lib/tml-ai-protocol.test.ts`, `src/lib/tml-ai-server.test.ts`.
- **SEO & tài liệu**: `src/routes/sitemap[.]xml.ts`, `public/robots.txt`, `.env.example`, `README.md`.

## Verification

- `git grep -n "themandarinleague\.bond"`: không còn kết quả nào ngoài thư mục lưu trữ lịch sử `docs/tasks/`.
- `npx tsc --noEmit`: PASS (0 lỗi).
- `npm test`: PASS 600/600 tests (70/70 files).
- `npm run build`: PASS (client + server Nitro build thành công).
- Lưu ý vận hành: đặt tạm `RESEND_FROM="The Mandarin League <noreply@themandarinleague.bond>"` trên Vercel cho đến khi verify `themandarinleague.com` trên Resend; cập nhật email trong CMS (`/admin/content`) nếu DB đang lưu `.bond`; sau khi test `.com` ổn thì đổi **Site URL** trên Supabase Auth và chỉnh 3 domain `.bond` cũ trên Vercel sang Redirect 308.
