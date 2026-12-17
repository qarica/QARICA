import type { LegalBasis } from "./bhyt-rule-legal";
import type { LogicCheck } from "./bhyt-rule-logic-check";

/**
 * Bảng bổ sung của NHÓM G1A (căn cứ pháp lý, đối chiếu logic, số hiệu sửa logic). CHỈ nhóm này được sửa file này.
 * Khóa phải là mã quy tắc thuộc nhóm (docs/bhyt/rule-groups.json). Giá trị ghi đè bảng nền cùng khóa.
 */
export const LEGAL_EXT: Record<string, LegalBasis[]> = {};
export const LOGIC_CHECK_EXT: Record<string, LogicCheck> = {};
export const LOGIC_REV_EXT: Record<string, number> = {};
