import { jsPDF } from "jspdf";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import type { AdminRegistration } from "./admin-types";

const MARGIN = 40;
const LABEL_WIDTH = 126;
const LINE_HEIGHT = 11;

export type RegistrationPhotoAttachment = {
  registrationCode: string;
  label: string;
  mimeType: "image/jpeg" | "image/png";
  bytes: ArrayBuffer;
};

function display(value: string | null | undefined) {
  return value?.trim() || "Not provided";
}

function formatDate(value: string | null) {
  if (!value) return "Not provided";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function attendance(value: boolean | null) {
  return value == null ? "Not marked" : value ? "Present" : "Absent";
}

function accepted(value: boolean | null, at: string | null) {
  if (value == null) return "Not provided";
  return `${value ? "Accepted" : "Not accepted"}${value && at ? ` · ${formatDate(at)}` : ""}`;
}

export function createRegistrationsPdf(registrations: AdminRegistration[], submittedRegistrationIds: ReadonlySet<string>) {
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const contentWidth = pageWidth - MARGIN * 2;
  const valueWidth = contentWidth - LABEL_WIDTH - 12;
  let y = MARGIN;

  const ensureSpace = (height: number) => {
    if (y + height > pageHeight - MARGIN) {
      pdf.addPage();
      y = MARGIN;
    }
  };

  const section = (title: string) => {
    ensureSpace(32);
    pdf.setFillColor(244, 241, 250);
    pdf.roundedRect(MARGIN, y, contentWidth, 20, 3, 3, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(75, 48, 96);
    pdf.text(title, MARGIN + 8, y + 13);
    y += 26;
  };

  const field = (label: string, value: string) => {
    const lines = pdf.splitTextToSize(value, valueWidth) as string[];
    const height = Math.max(LINE_HEIGHT, lines.length * LINE_HEIGHT) + 7;
    ensureSpace(height);
    pdf.setFontSize(8);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(85, 85, 95);
    pdf.text(label, MARGIN, y + 9);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(30, 30, 38);
    pdf.text(lines, MARGIN + LABEL_WIDTH, y + 9);
    pdf.setDrawColor(230, 228, 234);
    pdf.line(MARGIN, y + height, pageWidth - MARGIN, y + height);
    y += height;
  };

  const personFields = (title: string, person: AdminRegistration["leader"]) => {
    section(title);
    field("Name", display(person.name));
    field("Role", display(person.role));
    field("Email", display(person.email));
    field("Mobile", display(person.phone));
    field("College", display(person.college));
    field("Degree", display(person.degree));
    field("Department", display(person.department));
    field("Year", display(person.year));
    field("City", display(person.city));
    field("State", display(person.state));
    field("UG eligibility", person.ugEligible == null ? "Not provided" : person.ugEligible ? "Yes" : "No");
  };

  registrations.forEach((registration, index) => {
    if (index > 0) pdf.addPage();
    y = MARGIN;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(16);
    pdf.setTextColor(36, 24, 48);
    pdf.text("APPTHON - Registration details", MARGIN, y + 16);
    y += 28;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(90, 90, 100);
    pdf.text(`Generated ${formatDate(new Date().toISOString())}`, MARGIN, y + 8);
    y += 18;

    section("Registration");
    field("Registration ID", registration.code);
    field("Status", `${registration.status.charAt(0).toUpperCase()}${registration.status.slice(1)}`);
    field("Registered at", formatDate(registration.createdAt));
    field("Category", display(registration.category));

    personFields("Team leader", registration.leader);
    personFields("Team member", registration.partner);

    section("Project information");
    field("Project title", display(registration.project.title));
    field("Problem statement", display(registration.project.problem));
    field("Description", display(registration.project.description));
    field("Innovation & uniqueness", display(registration.project.innovation));
    field("Technology", display(registration.project.technology));
    field("Development stage", display(registration.project.stage));
    field("Project demonstration", display(registration.project.demo));
    field("Final project submission", submittedRegistrationIds.has(registration.id) ? "Submitted" : "Not submitted yet");

    section("Attendance and consent");
    field("Leader attendance", attendance(registration.leaderPresent));
    field("Team member attendance", attendance(registration.partnerPresent));
    field("Attendance updated", formatDate(registration.attendanceAt));
    field("Rules acknowledgement", accepted(registration.rulesAccepted, registration.rulesAcceptedAt));
    field("Privacy consent", accepted(registration.consent, registration.consentAt));
  });

  return pdf.output("arraybuffer");
}

export async function appendRegistrationPhotosPdf(
  pdfBytes: ArrayBuffer,
  attachments: RegistrationPhotoAttachment[],
): Promise<ArrayBuffer> {
  if (!attachments.length) return pdfBytes;

  const pdf = await PDFDocument.load(pdfBytes);
  const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);

  for (const attachment of attachments) {
    const title = `${attachment.registrationCode} - ${attachment.label}`;
    const image =
      attachment.mimeType === "image/jpeg"
        ? await pdf.embedJpg(attachment.bytes)
        : attachment.mimeType === "image/png"
          ? await pdf.embedPng(attachment.bytes)
          : null;
    if (!image) throw new Error(`Unsupported registration photo format: ${attachment.mimeType}`);

    const page = pdf.addPage();
    const pageWidth = page.getWidth();
    const pageHeight = page.getHeight();
    page.drawText(title, {
      x: MARGIN,
      y: pageHeight - MARGIN - 12,
      size: 12,
      font: boldFont,
      color: rgb(0.15, 0.1, 0.2),
      maxWidth: pageWidth - MARGIN * 2,
    });

    const dimensions = image.scale(1);
    const maxWidth = pageWidth - MARGIN * 2;
    const maxHeight = pageHeight - MARGIN * 2 - 30;
    const scale = Math.min(maxWidth / dimensions.width, maxHeight / dimensions.height, 1);
    const width = dimensions.width * scale;
    const height = dimensions.height * scale;
    page.drawImage(image, {
      x: (pageWidth - width) / 2,
      y: (pageHeight - 30 - height) / 2,
      width,
      height,
    });
  }

  const saved = await pdf.save();
  const output = new ArrayBuffer(saved.byteLength);
  new Uint8Array(output).set(saved);
  return output;
}
