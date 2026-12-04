export const TBA = "To be announced";

export const SETTING_FIELDS = [
  { key: "regOpen", label: "Registration opens", kind: "date" },
  { key: "regClose", label: "Registration closes", kind: "date" },
  { key: "submissionDeadline", label: "Project submission deadline", kind: "date" },
  { key: "shortlistDate", label: "Shortlisting announcement", kind: "date" },
  { key: "eventDate", label: "Competition rounds / event date", kind: "date" },
  { key: "eventTime", label: "Event and reporting time", kind: "text" },
  { key: "finalDate", label: "Final presentation", kind: "date" },
  { key: "awardDate", label: "Award ceremony", kind: "date" },
  { key: "venue", label: "Venue", kind: "text" },
  { key: "firstPrize", label: "First Prize", kind: "text" },
  { key: "secondPrize", label: "Second Prize", kind: "text" },
  { key: "institution", label: "Institution", kind: "text" },
  { key: "address", label: "Address", kind: "text" },
  { key: "facultyCoordinator", label: "Faculty coordinator", kind: "text" },
  { key: "facultyPhone", label: "Faculty phone", kind: "text" },
  { key: "contactEmail", label: "Contact email", kind: "text" },
  { key: "studentCoordinators", label: "Student coordinators", kind: "text" },
  { key: "contactPhone", label: "Contact phone", kind: "text" },
] as const;
export type SettingKey = (typeof SETTING_FIELDS)[number]["key"];
export type Settings = Partial<Record<SettingKey, string>>;
export const DEFAULT_SETTINGS: Settings = {
  regOpen: "2026-11-30",
  regClose: "2026-12-16",
  submissionDeadline: "2026-12-18",
  shortlistDate: "2026-12-18",
  eventDate: "2026-12-18",
  finalDate: "2026-12-18",
  awardDate: "2026-12-18",
  eventTime: "To be announced",
  venue: "Sree Sankaracharya Institute of Advanced Skills, Mangalore",
  address: "VI Floor, Paradigm Plaza, near A B Shetty Circle (near RTO Office), Pandeshwar, Mangaluru, Karnataka 57500",
  institution: "Sree Sankaracharya Institute of Advanced Skills, Mangalore",
  firstPrize: "₹5,000",
  secondPrize: "₹2,500",
  contactEmail: "Appthon2k26@gmail.com",
};
export const VENUE_DIRECTIONS_URL = "https://share.google/es4qz8SniGF74uNDD";

export function show(v: string | undefined | null): string {
  return v && v.trim() ? v.trim() : TBA;
}
export function showDate(v: string | undefined | null): string {
  if (!v || !v.trim()) return TBA;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export const SCHEDULE: { key: SettingKey; title: string; text: string }[] = [
  { key: "regOpen", title: "Registration opens", text: "Team leaders can register their two-member team and project idea." },
  { key: "regClose", title: "Registration closes", text: "Last day to register a team. One registration per team." },
  { key: "submissionDeadline", title: "Project submission deadline", text: "Submit your project, links and supporting documents through the Submit page." },
  { key: "shortlistDate", title: "Shortlisting announcement", text: "Shortlisted teams are announced after the first evaluation." },
  { key: "eventDate", title: "Competition rounds", text: "Projects are evaluated by at least two judges across seven criteria." },
  { key: "finalDate", title: "Final presentation", text: "Shortlisted teams present live: 10 minutes in total for presentation, demo and Q&A." },
  { key: "awardDate", title: "Award ceremony", text: "Winners are recognised and certificates are issued." },
];

export const RULE_CHAPTERS = [
  { id: "eligibility", num: "01", title: "Eligibility", items: [
    "Open exclusively to students currently enrolled in undergraduate (UG) degree programmes.",
    "Each team must consist of exactly two participants: one Team Leader and one Team Member.",
    "Both participants must upload a valid college ID card during registration.",
    "Every team must develop an application based on the single Social Impact theme.",
    "Participants must provide valid registration information — a valid college email and mobile number — and keep their registration ID.",
  ] },
  { id: "team", num: "02", title: "Team Participation Rules", items: [
    "Teams are exactly two members: one Team Leader and one Team Member, both named at registration.",
    "One registration per team, filed by the team leader.",
    "Team composition cannot change after the submission deadline without coordinator approval.",
    "Only the two registered members may present in the final round.",
    "A team may submit one project only, under the Social Impact theme.",
  ] },
  { id: "originality", num: "03", title: "Project Originality", items: [
    "No copy-pasting: copying and pasting code or content from existing applications, websites or other projects is strictly prohibited.",
    "Original content: all participants must develop their applications with unique and original content. Reusing identical content from other participants is not allowed.",
    "No existing projects: previously completed or currently working projects cannot be presented as submissions. Only applications newly developed for this event are permitted.",
    "Code understanding: every team member must understand the application’s source code and be prepared to explain its functionality, logic and implementation to the judges.",
    "Credited third-party libraries, APIs and open-source code are allowed and are not treated as prohibited copying — they must be credited in the submission.",
    "AI tools may assist (code, copy, design) but the team must be able to explain and defend every part of the submission.",
  ] },
  { id: "submission", num: "04", title: "Submission Guidelines", items: [
    "Register first, then submit through the Project Submission page before the published deadline.",
    "Supporting documents: PDF / DOC / PPT / ZIP / images / video, max 10 MB per file, max 5 files.",
    "Demo links must be live at judging time. A broken demo link counts against the technical score.",
    "Late submissions are not accepted unless the organisers extend the deadline publicly.",
  ] },
  { id: "presentation", num: "05", title: "Presentation & Q&A", items: [
    "Every participating team receives a total of 10 minutes for its final presentation and evaluation.",
    "Within these 10 minutes, explain the problem, proposed solution and application functionality, demonstrate the working application, and answer the judges’ questions about the project’s technical implementation and decisions.",
    "Only the two registered team members may participate in the final presentation.",
  ] },
] as const;

export const DISQUALIFICATION = [
  "Plagiarism, misrepresentation of authorship, or submitting another team’s work.",
  "Copy-pasted code or content, or reusing content identical to another participant’s submission.",
  "Presenting a previously completed or currently working project that was not newly developed for this event.",
  "A team’s inability to explain their application’s source code, functionality, logic or implementation to the judges.",
  "Duplicate registrations to game shortlisting, or registering under false college / identity details.",
  "Offensive, discriminatory or unlawful content in the project, demo or presentation.",
  "Attempting to influence judges, or sharing confidential judging information.",
  "Missing the submission deadline or failing verification (registration ID + email).",
];
