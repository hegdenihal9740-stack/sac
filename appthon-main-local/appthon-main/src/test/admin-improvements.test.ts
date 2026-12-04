import { describe, expect, it } from "vitest";
import { collegeCounts, duplicateContacts, eventScheduleCsv, filterProjects } from "@/lib/admin-logic";
import { saveSettingsInputSchema } from "@/lib/admin-panel.functions";
import { testAdminData, testRegistrations } from "./admin-fixtures";

describe("admin improvements", () => {
  it("flags registrations sharing an email or phone", () => {
    const [a, b] = testRegistrations;
    const dup = duplicateContacts([a!, { ...b!, partner: { ...b!.partner, email: a!.leader.email!.toUpperCase() } }]);
    expect([...dup.keys()].sort()).toEqual([a!.id, b!.id].sort());
    const solo = { ...a!.partner, email: "x@y.in", phone: "1" };
    expect(duplicateContacts([{ ...a!, partner: solo }, { ...b!, leader: { ...solo, email: "z@y.in", phone: "2" }, partner: { ...solo, email: "w@y.in", phone: "3" } }]).size).toBe(0);
  });
  it("counts teams per college", () => {
    const c = collegeCounts(testRegistrations);
    expect(c.reduce((s, x) => s + x.count, 0)).toBe(testRegistrations.length);
  });
  it("filters projects by status and search", () => {
    const p = [{ code: "A1", title: "Water app", status: "approved", registrationId: "r" }, { code: "B2", title: "Food", status: "registered", registrationId: "r" }];
    expect(filterProjects(p, "pending", "").map((x) => x.code)).toEqual(["B2"]);
    expect(filterProjects(p, "all", "water").map((x) => x.code)).toEqual(["A1"]);
  });
  it("exports the event schedule", () => {
    const csv = eventScheduleCsv(testAdminData.settings);
    expect(csv).not.toContain("PREVIEW");
    expect(csv).toContain("Event and reporting time,To be announced");
    expect(csv).toContain("Registration opens");
  });
  it("accepts partial settings updates", () => {
    expect(saveSettingsInputSchema.parse({ values: { regClose: "2026-12-17" } })).toEqual({
      values: { regClose: "2026-12-17" },
    });
  });
});

describe("attendance", () => {
  it("counts people and full teams", async () => {
    const { attendanceStats } = await import("@/lib/admin-logic");
    const [a, b] = testRegistrations;
    expect(attendanceStats([{ ...a!, leaderPresent: true, partnerPresent: true }, { ...b!, leaderPresent: false, partnerPresent: null }])).toEqual({ present: 2, absent: 1, unmarked: 1, fullTeams: 1 });
  });
});
