import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildStoredZip, crc32 } from "./zip-store";

const enc = (s: string) => new TextEncoder().encode(s);

describe("zip-store", () => {
  it("crc32 matches the standard check value", () => {
    expect(crc32(enc("123456789"))).toBe(0xcbf43926);
  });
  it("writes signatures, counts and deduplicates names", () => {
    const zip = buildStoredZip([{ name: "a.xlsx", data: enc("one") }, { name: "a.xlsx", data: enc("two") }]);
    const v = new DataView(zip.buffer);
    expect(v.getUint32(0, true)).toBe(0x04034b50);
    expect(v.getUint32(zip.length - 22, true)).toBe(0x06054b50);
    expect(v.getUint16(zip.length - 12, true)).toBe(2);
    const text = new TextDecoder().decode(zip);
    expect(text).toContain("a.xlsx");
    expect(text).toContain("a-2.xlsx");
  });
  it("opens with the system unzip when available", () => {
    const dir = mkdtempSync(join(tmpdir(), "zipstore-"));
    const file = join(dir, "t.zip");
    writeFileSync(file, buildStoredZip([{ name: "x.txt", data: enc("hello") }, { name: "y.txt", data: enc("world!") }]));
    let ok = true;
    try { execFileSync("unzip", ["-o", "-q", file, "-d", dir]); } catch (e: any) { if (e?.code === "ENOENT") ok = false; else throw e; }
    if (!ok) return;
    expect(readFileSync(join(dir, "x.txt"), "utf8")).toBe("hello");
    expect(readFileSync(join(dir, "y.txt"), "utf8")).toBe("world!");
  });
});
