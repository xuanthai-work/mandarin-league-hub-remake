# TASK-GE-256-TASK-STREAK-PROD-CHECK

- **Ngày**: 2026-12-15
- **Kết quả QA**: PASS

## Bối cảnh & yêu cầu

Prod có thể thiếu migration `0094` và `0095` (và cần xác nhận `0093`). Supabase bảo trì nên cần sẵn một file chỉ đọc để kiểm tra khi chạy lại. Lần giao đầu hiểu nhầm thành file gộp ba migration; đã xóa file đó và làm lại đúng yêu cầu.

## Thay đổi

- `supabase/migrations/0096_task_streak_prod_check.sql` (mới): một câu `SELECT` read-only trả 6 cột `true/false` (`m0093_members`, `m0093_tasks`, `m0093_rpc`, `m0093_review`, `m0094`, `m0095`), kèm comment hướng dẫn chạy migration nào khi cột là `false`. Không có DDL/DML.
- `supabase/migrations/0096_task_streak_prod_catchup.sql`: đã xóa (file sai của lần giao đầu, chưa từng commit).

## Verification

- `rg -in "create|alter|drop|insert|update|delete|grant|revoke"` trên file mới: 0 kết quả (Dev).
- `git status`: chỉ có file mới; QA đọc lại nội dung file khớp nguyên văn spec.
- Không đổi TS nên không chạy tsc/lint/test.

> **Vận hành:** không phải migration cần apply. Dán nội dung vào SQL Editor của prod khi Supabase hết bảo trì; cột nào `false` thì chạy migration tương ứng theo thứ tự 0093 → 0094 → 0095.
