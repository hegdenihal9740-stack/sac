import { z } from "zod";

export const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year"] as const;
export const STAGES = ["Idea", "Prototype", "MVP / Working Product", "Launched / Live Users"] as const;

export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh",
  "Lakshadweep", "Puducherry",
] as const;

/** Digits only, keeping the last 10 for Indian-style mobile numbers with a country code. */
export function normalizePhone(v: string): string {
  const d = v.replace(/\D/g, "");
  return d.length > 10 && d.startsWith("91") ? d.slice(-10) : d;
}

const req = (label: string, max = 120) => z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);

const person = z.object({
  name: req("Full name", 100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(255),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Enter a 10-digit mobile number"),
  college: req("College name", 160),
  degree: req("Undergraduate degree programme", 120),
  department: req("Department"),
  year: z.enum(YEARS, { message: "Choose a year of study" }),
  city: req("City", 80),
  state: req("State", 80),
  ugEligible: z.literal(true, { message: "You must confirm current enrollment in an undergraduate degree programme" }),
});
export type Person = z.infer<typeof person>;

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/\S+\.\S+/.test(v), "Enter a full link starting with https://");

export const registrationSchema = z
  .object({
    leader: person,
    partner: person,
    project: z.object({
      title: req("Project title", 150),
      problem: z.string().trim().min(20, "Problem statement must be at least 20 characters").max(2000),
      description: req("Project description", 4000),
      innovation: req("Innovation & uniqueness", 2000),
      technology: req("Technology used", 500),
      stage: z.enum(STAGES, { message: "Choose a development stage" }),
      demo: optionalUrl,
    }),
    rulesAccepted: z.literal(true, { message: "You must read and accept the APPTHON Rules & Regulations" }),
    consent: z.literal(true, { message: "You must agree to the rules and privacy notice" }),
  })
  .superRefine((d, ctx) => {
    if (d.leader.email === d.partner.email)
      ctx.addIssue({ code: "custom", path: ["partner", "email"], message: "Team Member needs a different email from the Team Leader" });
    if (normalizePhone(d.leader.phone) === normalizePhone(d.partner.phone))
      ctx.addIssue({ code: "custom", path: ["partner", "phone"], message: "Team Member needs a different mobile number from the Team Leader" });
  });
export type RegistrationInput = z.infer<typeof registrationSchema>;

export const verifySchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^APX-[A-Z0-9]{6}$/, "Registration ID looks like APX-XXXXXX"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

export const ACCEPTED_EXT = ["pdf", "doc", "docx", "ppt", "pptx", "zip", "png", "jpg", "jpeg", "mp4", "mov"] as const;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_FILES = 5;

export const EXT_MIME: Record<(typeof ACCEPTED_EXT)[number], readonly string[]> = {
  pdf: ["application/pdf"],
  doc: ["application/msword"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  ppt: ["application/vnd.ms-powerpoint"],
  pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  zip: ["application/zip", "application/x-zip-compressed", "application/x-zip", "multipart/x-zip"],
  png: ["image/png"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  mp4: ["video/mp4"],
  mov: ["video/quicktime"],
};

export function fileExt(name: string): string {
  return name.includes(".") ? (name.split(".").pop()?.toLowerCase() ?? "") : "";
}

/** The content type a file is stored with, taken from its extension. */
export function storedMime(name: string): string {
  return EXT_MIME[fileExt(name) as keyof typeof EXT_MIME]?.[0] ?? "application/octet-stream";
}

/** Problem with a file, or null. An empty browser-reported type is allowed; a mismatched one is not. */
export function fileProblem(name: string, size: number, type = ""): string | null {
  const ext = fileExt(name);
  if (!(ACCEPTED_EXT as readonly string[]).includes(ext)) return `${name}: this file type is not accepted`;
  const mimes = EXT_MIME[ext as keyof typeof EXT_MIME];
  if (type && !mimes.includes(type.toLowerCase())) return `${name}: the file contents don't match a .${ext} file`;
  if (size > MAX_FILE_BYTES) return `${name}: larger than 10 MB`;
  if (size <= 0) return `${name}: the file is empty`;
  return null;
}

export const fileMetaSchema = z.object({
  name: z.string().min(1).max(200),
  size: z.number().int().positive().max(MAX_FILE_BYTES),
  type: z.string().max(120),
});

export const codeSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^APX-[A-Z0-9]{6}$/, "Registration ID looks like APX-XXXXXX"),
});

export const finalSubmissionSchema = codeSchema.extend({
  demo: optionalUrl,
  acknowledged: z.literal(true, { message: "Please confirm these are your final project materials" }),
  files: z.array(fileMetaSchema.extend({ path: z.string().min(1).max(400) })).min(1, "Add at least one project file").max(MAX_FILES, `Up to ${MAX_FILES} files`),
});

export const submissionSchema = z.object({
  title: req("Project title", 150),
  description: z.string().trim().min(30, "Description must be at least 30 characters").max(5000),
  demo: optionalUrl,
  video: optionalUrl,
});

export function generateCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return "APX-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
