# TASK-GE-268: Nhãn quyền tự xuống dòng trong drawer thành viên

## Bối cảnh & yêu cầu

Drawer chi tiết thành viên bị cuộn ngang (703px trong khung 549px ở 1440px) vì `StatusPill` gắn cứng `whitespace-nowrap` và nhãn quyền dài.

## Thay đổi

- `MemberPermissionsSection.tsx`: `ScopePill` truyền `className="max-w-full whitespace-normal! rounded-lg! text-left"`. `StatusPill` không đổi.

## Kết quả nghiệm thu

- Gate (Dev): tsc 0 lỗi, lint 0 lỗi (30 warning cũ), test 733/733 pass.
- Playwright: Co-founder và Trưởng Ban test ở 1440px và 390px, không cuộn ngang, không nhãn nào bị cắt, nhãn dài xuống dòng.
