# NEXT ACTIONS (thứ tự thực hiện)
1. Khi hạn mức reset (16/12 07:00 UTC): đọc nguyên văn từ Drive cho nhóm A (7.72, 3.101, 3.97, 3.22, 3.44, 3.58, 6.68, 7.70, 8.1); chỉ viết rule khi có điều kiện thực thi + trường dữ liệu; đăng ký ở `bhyt-rule-owner/meta/explain`, chạy `node scripts/gen-bhyt-logic-manifest.mjs && node scripts/gen-bhyt-rule-master.mjs`, nâng số quy tắc trong 2 test catalog.
2. Rà migration 20261214000002–000005 (từ remote) rồi chuẩn bị gói áp production (backup `supabase db dump`) — CHỜ DUYỆT.
3. Clean clone (vclone103) cho SHA cuối + check-runs; đưa PR #839 sang Ready for review khi CI xanh.
4. Rà 198 IMPLEMENTED_UNVERIFIED theo nhóm; sửa ánh xạ chuyên đề→rule sai.
5. Data Master: parser cho trường mà rule thật sự cần (MA_DKBD, NGAY_TTOAN, MA_KHUVUC…).
