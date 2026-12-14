import { describe, expect, it } from "vitest";
// @ts-expect-error script .mjs không có khai báo kiểu
import { computeManifest } from "../../scripts/gen-bhyt-logic-manifest.mjs";
import { LOGIC_HASH, LOGIC_MANIFEST } from "./bhyt-logic-manifest.generated";

describe("manifest logic quy tắc BHYT (phiên bản tự động theo source)", () => {
  it("khớp với source hiện tại — nếu FAIL: chạy `node scripts/gen-bhyt-logic-manifest.mjs` rồi commit", () => {
    const { files, hash } = computeManifest();
    const changed = Object.keys(files).filter((f) => files[f] !== LOGIC_MANIFEST[f]);
    expect(changed).toEqual([]);
    expect(hash).toBe(LOGIC_HASH);
  });
});
