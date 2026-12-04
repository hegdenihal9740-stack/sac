import { SCHEDULE, show, showDate, VENUE_DIRECTIONS_URL } from "./content";
import type { AdminData, AdminProject, AdminRegistration, RegStatus } from "./admin-types";

/** Database statuses map to the three admin statuses; anything not yet decided is Pending. */
export function normStatus(raw: string): RegStatus {
  if (raw === "approved" || raw === "rejected") return raw;
  if (raw === "disqualified") return "rejected";
  return "pending";
}

export function overviewStats(d: Pick<AdminData, "registrations" | "projects">) {
  const c = { total: d.registrations.length, pending: 0, approved: 0, rejected: 0 };
  for (const r of d.registrations) c[r.status]++;
  return { ...c, submissions: d.projects.length };
}

export function filterRegistrations(list: AdminRegistration[], status: RegStatus | "all", q: string) {
  const s = q.trim().toLowerCase();
  return list.filter((r) => {
    if (status !== "all" && r.status !== status) return false;
    if (!s) return true;
    return [r.code, r.leader.name, r.partner.name, r.project.title, r.leader.college, r.partner.college].some((v) => v?.toLowerCase().includes(s));
  });
}

export function registeredProjectsWithoutSubmission(registrations: AdminRegistration[], projects: AdminProject[]) {
  const submittedRegistrationIds = new Set(projects.map((project) => project.registrationId));
  return registrations.filter((registration) =>
    !submittedRegistrationIds.has(registration.id) && registration.project.title.trim().length > 0,
  );
}

export function toCsv(rows: (string | number | boolean | null | undefined)[][]): string {
  return rows
    .map((r) => r.map((v) => {
      const raw = v == null ? "" : String(v);
      const s = typeof v === "string" && /^[\t\r\n ]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(","))
    .join("\r\n");
}

const att = (v: boolean | null) => (v == null ? "Not marked" : v ? "Present" : "Absent");
export const REGISTRATION_EXPORT_HEADERS = [
  "Registration ID", "Status", "Registered at", "Category",
  "Leader name", "Leader role", "Leader email", "Leader mobile", "Leader college", "Leader degree", "Leader department", "Leader year", "Leader city", "Leader state", "Leader UG eligibility",
  "Team member name", "Team member role", "Team member email", "Team member mobile", "Team member college", "Team member degree", "Team member department", "Team member year", "Team member city", "Team member state", "Team member UG eligibility",
  "Project title", "Problem statement", "Description", "Innovation", "Technology", "Development stage", "Demo link", "Project submission",
  "Leader attendance", "Team member attendance", "Attendance updated",
  "Rules acknowledgement", "Rules acknowledgement time", "Privacy consent", "Privacy consent time",
] as const;

const value = (v: string | null | undefined) => v ?? "";
const yesNo = (v: boolean | null) => v == null ? "Not provided" : v ? "Yes" : "No";

export function registrationExportRows(list: AdminRegistration[], submittedRegistrationIds: ReadonlySet<string> = new Set()): string[][] {
  const personValues = (p: AdminRegistration["leader"]) => [
    value(p.name), value(p.role), value(p.email), value(p.phone), value(p.college),
    value(p.degree), value(p.department), value(p.year), value(p.city), value(p.state), yesNo(p.ugEligible),
  ];
  const accepted = (v: boolean | null) => v == null ? "Not provided" : v ? "Accepted" : "Not accepted";
  return list.map((r) => [
    r.code, r.status, r.createdAt, value(r.category),
    ...personValues(r.leader),
    ...personValues(r.partner),
    value(r.project.title), value(r.project.problem), value(r.project.description), value(r.project.innovation),
    value(r.project.technology), value(r.project.stage), value(r.project.demo),
    submittedRegistrationIds.has(r.id) ? "Submitted" : "Not submitted yet",
    att(r.leaderPresent), att(r.partnerPresent), value(r.attendanceAt),
    accepted(r.rulesAccepted), value(r.rulesAcceptedAt), accepted(r.consent), value(r.consentAt),
  ]);
}

export function eventScheduleCsv(settings: Record<string, string>): string {
  const rows = [
    ["Event details", "Event date", showDate(settings["eventDate"]), ""],
    ["Event details", "Event and reporting time", show(settings["eventTime"]), ""],
    ["Event details", "Venue", show(settings["venue"]), ""],
    ["Event details", "Address", show(settings["address"]), ""],
    ["Event details", "Directions", VENUE_DIRECTIONS_URL, ""],
    ...SCHEDULE.map((milestone) => ["Milestone", milestone.title, showDate(settings[milestone.key]), milestone.text]),
  ];
  return toCsv([["Section", "Item", "Date or value", "Details"], ...rows]);
}

/** Emails or phone numbers used by more than one registration (leader or partner), mapped to the registration ids that share them. */
export function duplicateContacts(list: AdminRegistration[]): Map<string, string[]> {
  const seen = new Map<string, Set<string>>();
  const add = (key: string | null | undefined, id: string) => {
    const k = key?.trim().toLowerCase().replace(/[\s-]/g, "");
    if (!k) return;
    seen.set(k, (seen.get(k) ?? new Set()).add(id));
  };
  for (const r of list) for (const p of [r.leader, r.partner]) { add(p.email, r.id); add(p.phone, r.id); }
  const byReg = new Map<string, string[]>();
  for (const [k, ids] of seen) if (ids.size > 1) for (const id of ids) byReg.set(id, [...(byReg.get(id) ?? []), k]);
  return byReg;
}

/** Team counts per leader college, largest first. */
export function collegeCounts(list: AdminRegistration[]): { college: string; count: number }[] {
  const m = new Map<string, number>();
  for (const r of list) { const c = r.leader.college?.trim() || "Not provided"; m.set(c, (m.get(c) ?? 0) + 1); }
  return [...m].map(([college, count]) => ({ college, count })).sort((a, b) => b.count - a.count || a.college.localeCompare(b.college));
}

export function filterProjects<P extends { code: string; title: string; status: string; registrationId: string }>(list: P[], status: RegStatus | "all", q: string, teamOf: (regId: string) => string = () => ""): P[] {
  const s = q.trim().toLowerCase();
  return list.filter((p) => (status === "all" || normStatus(p.status) === status) && (!s || [p.code, p.title, teamOf(p.registrationId)].some((v) => v.toLowerCase().includes(s))));
}

/** Attendance counts: people present/absent/unmarked, and teams where both members are present. */
export function attendanceStats(list: AdminRegistration[]) {
  const c = { present: 0, absent: 0, unmarked: 0, fullTeams: 0 };
  for (const r of list) {
    for (const v of [r.leaderPresent, r.partnerPresent]) c[v == null ? "unmarked" : v ? "present" : "absent"]++;
    if (r.leaderPresent && r.partnerPresent) c.fullTeams++;
  }
  return c;
}
