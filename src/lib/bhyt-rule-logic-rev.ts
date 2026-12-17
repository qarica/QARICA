import { EXT_LOGIC_REV } from "./bhyt-rule-ext-all";
/**
 * Số hiệu sửa đổi LOGIC của từng quy tắc (công thức, điều kiện, ngoại lệ nằm trong mã, không nằm trong bảng tham số).
 * BẮT BUỘC tăng số này khi sửa logic một quy tắc mà mã quy tắc, nhãn, hướng dẫn và căn cứ không đổi — để `ruleMasterVersion` đổi theo.
 * Quy tắc không có trong bảng = sửa đổi 1.
 */
const RULE_LOGIC_REV_BASE: Record<string, number> = {
  DVKT_JOINT_INJECTION_OVER_CASE_CAP: 4,
  LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX: 2,
  DVKT_CLOSED_SUCTION_OVER_BED_DAYS: 3,
  BED_FOLDING_FULL_PRICE: 2,
  DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE: 2,
  VTYT_IV_CATHETER_OVER_DAYS: 2,
  LAB_PROCALCITONIN_OVER_ONCE_PER_DAY: 5,
  LAB_NEED_PICCO_NO_SHOCK: 2,
  VTYT_TOTAL_OVER_45_SALARY: 2,
  REF_VTYT_PAY_SEPARATELY: 2,
  DRUG_DOSE_OVER_LABEL_MAX: 1,
  DRUG_AGE_COLISTIN_UNDER_2_MONTHS: 1,
};
export const RULE_LOGIC_REV: Record<string, number> = { ...RULE_LOGIC_REV_BASE, ...EXT_LOGIC_REV };
