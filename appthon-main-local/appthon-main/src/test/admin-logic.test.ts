import { describe, expect, it } from "vitest";
import { filterRegistrations, normStatus, overviewStats, registeredProjectsWithoutSubmission, REGISTRATION_EXPORT_HEADERS, registrationExportRows, toCsv } from "@/lib/admin-logic";
import { testAdminData, testRegistrations } from "./admin-fixtures";

describe("admin rules", () => {
  it("treats undecided and removed database statuses as pending", () => { expect(normStatus("registered")).toBe("pending"); expect(normStatus("shortlisted")).toBe("pending"); });
  it("counts supplied registrations and projects", () => expect(overviewStats(testAdminData)).toMatchObject({ total: 3, pending: 2, approved: 1, rejected: 0, submissions: 2 }));
  it("searches by registration ID and college", () => {
    expect(filterRegistrations(testRegistrations, "all", "test-002").map((r) => r.code)).toEqual(["TEST-002"]);
    expect(filterRegistrations(testRegistrations, "pending", "north test college")).toHaveLength(2);
  });
  it("finds registered projects without a final submission", () => {
    expect(registeredProjectsWithoutSubmission(testRegistrations, testAdminData.projects).map((r) => r.code)).toEqual(["TEST-001"]);
  });
  it("escapes commas and quotes in CSV", () => expect(toCsv([["a,b", 'say "hi"']])).toBe('"a,b","say ""hi"""'));
  it("neutralizes spreadsheet formulas in CSV text cells", () => expect(toCsv([["=1+1", "  @SUM(A1,A2)"]])).toBe("'=1+1,\"'  @SUM(A1,A2)\""));
  it("exports full registration and student details", () => {
    const row = registrationExportRows(testRegistrations, new Set(["registration-1"]))[0]!;
    expect(row).toHaveLength(REGISTRATION_EXPORT_HEADERS.length);
    expect(REGISTRATION_EXPORT_HEADERS).toContain("Leader name");
    expect(REGISTRATION_EXPORT_HEADERS).toContain("Team member email");
    expect(REGISTRATION_EXPORT_HEADERS).toContain("Problem statement");
    expect(row[REGISTRATION_EXPORT_HEADERS.indexOf("Leader name")]).toBe("Leader One");
    expect(row[REGISTRATION_EXPORT_HEADERS.indexOf("Team member email")]).toBe("registration-1@example.test");
    expect(row[REGISTRATION_EXPORT_HEADERS.indexOf("Project title")]).toBe("Test Project One");
    expect(row[REGISTRATION_EXPORT_HEADERS.indexOf("Project submission")]).toBe("Submitted");
  });
});
