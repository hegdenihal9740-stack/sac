import { DEFAULT_SETTINGS, show, showDate, TBA, type Settings, VENUE_DIRECTIONS_URL } from "./content";

type RegistrationConfirmationInput = {
  id: string;
  code: string;
  projectTitle: string;
  leader: { name: string; email: string };
  partner: { name: string; email: string };
};

export function buildRegistrationConfirmationMessages(
  registration: RegistrationConfirmationInput,
  siteOrigin: string,
  overrides: Settings = {},
) {
  const settings = { ...DEFAULT_SETTINGS, ...overrides };
  const rulesUrl = new URL(`${import.meta.env.BASE_URL}rules`, siteOrigin).toString();
  const scheduleUrl = new URL(`${import.meta.env.BASE_URL}schedule`, siteOrigin).toString();
  const eventTime = show(settings.eventTime);
  const timingNotice =
    eventTime === TBA
      ? "Exact check-in and session timings are not announced yet. We will update the Schedule page and notify both registered email addresses when they are confirmed."
      : "";

  return [registration.leader, registration.partner].map((recipient) => ({
    kind: "registration_confirmation",
    to_email: recipient.email,
    subject: `APPTHON 2026 registration confirmed — ${registration.code}`,
    body: [
      `Hello ${recipient.name},`,
      "",
      "Your team registration for APPTHON 2026 is confirmed.",
      "",
      "TEAM AND PROJECT",
      `Team Leader: ${registration.leader.name}`,
      `Team Member: ${registration.partner.name}`,
      `Project: ${registration.projectTitle}`,
      `Registration ID: ${registration.code}`,
      "Keep this ID. Either registered team member can use it with their own registered email address on the Submit page.",
      "",
      "EVENT DETAILS",
      `Event date: ${showDate(settings.eventDate)}`,
      `Event and reporting time: ${eventTime}`,
      `Venue: ${show(settings.venue)}`,
      `Address: ${show(settings.address)}`,
      `Directions: ${VENUE_DIRECTIONS_URL}`,
      timingNotice,
      "",
      "RULES AND GUIDELINES",
      `Read the competition rules and requirements: ${rulesUrl}`,
      "",
      "PROGRAMME AND NEXT STEPS",
      "1. Build your application for the Social Impact theme.",
      "2. Submit the completed project and supporting materials by the published submission deadline using your Registration ID and registered email.",
      `3. Check the Schedule page for the shortlisting announcement and competition milestones: ${scheduleUrl}`,
      "4. Projects are evaluated by at least two judges across seven criteria.",
      "5. Shortlisted teams have 10 minutes total for the final presentation, demo and Q&A.",
      "6. Awards and certificates follow the published schedule.",
      "",
      `Questions: ${show(settings.contactEmail)}`,
    ]
      .filter(Boolean)
      .join("\n"),
    registration_id: registration.id,
  }));
}
