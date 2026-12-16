import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const calendar = readFileSync("src/app/(app)/calendar/page.tsx", "utf8");
const tasks = readFileSync("src/app/(app)/tasks/page.tsx", "utf8");

describe("bấm nhắc việc trên Lịch công tác mở đúng việc", () => {
  it("lịch trỏ tới đúng nhắc việc, không còn về trang Việc của tôi chung chung", () => {
    expect(calendar).toContain("href:`/tasks?tab=REMINDER&focus=p-${reminder.id}#work-p-${reminder.id}`");
    expect(calendar).not.toContain('subtitle:"Nhắc việc cá nhân",href:"/tasks",');
  });
  it("Việc của tôi nhận ?focus, mở đúng trang và gắn id cho dòng", () => {
    expect(tasks).toContain("const focusIdx=focusKey?weekScoped.findIndex(r=>r.key===focusKey):-1;");
    expect(tasks).toContain("id={`work-${r.key}`}");
  });
});
