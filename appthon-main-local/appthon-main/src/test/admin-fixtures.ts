import type { AdminData, AdminRegistration } from "@/lib/admin-types";

const person = (name: string, email: string, phone: string, college: string) => ({
  name,
  email,
  phone,
  college,
  degree: null,
  department: null,
  year: null,
  city: null,
  state: null,
  ugEligible: null,
  role: null,
});

function registration({
  id,
  code,
  status,
  name,
  email,
  phone,
  college,
  title,
}: {
  id: string;
  code: string;
  status: AdminRegistration["status"];
  name: string;
  email: string;
  phone: string;
  college: string;
  title: string;
}): AdminRegistration {
  return {
    id,
    code,
    status,
    rawStatus: status,
    createdAt: "2026-11-29T10:00:00.000Z",
    category: "Social Impact",
    leader: person(name, email, phone, college),
    partner: person(`${name} teammate`, `${id}@example.test`, `${phone}9`, college),
    project: {
      title,
      problem: null,
      description: null,
      innovation: null,
      technology: null,
      stage: null,
      demo: null,
    },
    leaderPresent: null,
    partnerPresent: null,
    attendanceAt: null,
    rulesAccepted: null,
    rulesAcceptedAt: null,
    consent: null,
    consentAt: null,
  };
}

export const testRegistrations = [
  registration({
    id: "registration-1",
    code: "TEST-001",
    status: "pending",
    name: "Leader One",
    email: "leader1@example.test",
    phone: "9000000001",
    college: "North Test College",
    title: "Test Project One",
  }),
  registration({
    id: "registration-2",
    code: "TEST-002",
    status: "approved",
    name: "Leader Two",
    email: "leader2@example.test",
    phone: "9000000002",
    college: "South Test College",
    title: "Test Project Two",
  }),
  registration({
    id: "registration-3",
    code: "TEST-003",
    status: "pending",
    name: "Leader Three",
    email: "leader3@example.test",
    phone: "9000000003",
    college: "North Test College",
    title: "Test Project Three",
  }),
] satisfies AdminRegistration[];

export const testAdminData: AdminData = {
  registrations: testRegistrations,
  projects: [
    {
      id: "project-1",
      registrationId: "registration-3",
      code: "TEST-003",
      title: "Test Project Three",
      description: null,
      demoUrl: null,
      videoUrl: null,
      status: "pending",
      submittedAt: "2026-11-29T10:00:00.000Z",
      acknowledged: true,
      acknowledgedAt: "2026-11-29T10:00:00.000Z",
      files: [],
    },
    {
      id: "project-2",
      registrationId: "registration-2",
      code: "TEST-002",
      title: "Test Project Two",
      description: null,
      demoUrl: null,
      videoUrl: null,
      status: "pending",
      submittedAt: "2026-11-29T10:00:00.000Z",
      acknowledged: true,
      acknowledgedAt: "2026-11-29T10:00:00.000Z",
      files: [],
    },
  ],
  emails: [],
  announcements: [],
  settings: {},
  emailDelivery: { enabled: false, senderConfigured: false, resendConfigured: false },
};
