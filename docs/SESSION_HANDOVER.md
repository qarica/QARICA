# SESSION HANDOVER (14/12/2026)
- Nhánh làm việc: local `bhyt-v2` → push `git push origin bhyt-v2:chatgpt/bhyt-v2-core-fixes`; PR #839 (draft). HEAD tại thời điểm viết: xem `git log -1` (trước commit tài liệu này là `a6342ba1`).
- Đã xong: migration bảo mật + test 2 tổ chức; rule EXAM_VISIT_RATIO_SCALE; merge nhánh remote (304 quy tắc); FINAL-HANDOVER thống nhất; bộ tài liệu trạng thái.
- Đang dở/chưa làm: xem MASTER_BACKLOG (B-03…B-11).
- Lệnh kiểm gần nhất: `npx tsc --noEmit` sạch; `npx vitest run` 479 file/3393 pass; `npm run lint` 0 error. Clean clone gần nhất a6342ba1: CHƯA.
- Blocker thực tế: hạn mức tuần của agent (reset 16/12 07:00 UTC); nguồn pháp lý bị chặn; duyệt người dùng cho migration/merge.
- Quy tắc cứng (CLAUDE.md + người dùng): không áp migration production, không merge/deploy, không động Kho XN, chỉ dữ liệu giả lập, không đưa dữ liệu bệnh nhân/nhân sự lên GitHub.
