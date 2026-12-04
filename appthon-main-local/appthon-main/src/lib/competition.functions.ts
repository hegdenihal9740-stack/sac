import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { fileMetaSchema, fileProblem, MAX_FILES, registrationSchema, submissionSchema, verifySchema } from "./registration";
import { phpAppthonRequest } from "./php-api.server";

type RegistrationResult =
  | { ok: true; code: string; title: string; leaderName: string; partnerName: string; stage: string; emailQueued: boolean }
  | { ok: false; duplicate?: boolean; error: string };
type VerificationResult =
  | { ok: true; code: string; title: string; leaderName: string; partnerName: string }
  | { ok: false; error: string };
type SubmissionResult =
  | { ok: true; receipt: { id: string; code: string; leaderName: string; partnerName: string; title: string; submittedAt: string; fileCount: number } }
  | { ok: false; error: string };

export const registerTeam = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => registrationSchema.parse(d))
  .handler(({ data }) => phpAppthonRequest<RegistrationResult>("/registrations", "POST", data));

export const registrationUploadSchema = verifySchema.extend({
  files: z.array(z.object({
    role: z.enum(["leader-photo", "leader-id", "partner-photo", "partner-id"]),
    name: z.string().min(1).max(200),
    size: z.number().int().positive().max(5 * 1024 * 1024),
    type: z.string().max(120),
  })).min(1).max(4),
});

export const prepareRegistrationUploads = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => registrationUploadSchema.parse(d))
  .handler(async ({ data }) => {
    const verified = await phpAppthonRequest<VerificationResult>(
      "/teams/verify",
      "POST",
      { code: data.code, email: data.email },
    );
    if (!verified.ok) return { ok: false as const, error: verified.error || "Registration could not be verified." };
    const uploads = data.files.map(({ role, name, type }) => {
      const allowed = role.endsWith("-photo")
        ? ["image/jpeg", "image/png", "image/webp"]
        : ["application/pdf", "image/jpeg", "image/png", "image/webp"];
      if (!allowed.includes(type)) throw new Error(`${name}: unsupported file type`);
      return { role, name, contentType: type };
    });
    return { ok: true as const, uploads };
  });

export const verifyTeam = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => verifySchema.parse(d))
  .handler(({ data }) => phpAppthonRequest<VerificationResult>("/teams/verify", "POST", data));

const prepareSchema = verifySchema.extend({ files: z.array(fileMetaSchema).max(MAX_FILES) });

export const prepareUploads = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => prepareSchema.parse(d))
  .handler(async ({ data }) => {
    for (const file of data.files) {
      const problem = fileProblem(file.name, file.size);
      if (problem) return { ok: false as const, error: problem };
    }
    const verified = await phpAppthonRequest<VerificationResult>(
      "/teams/verify",
      "POST",
      { code: data.code, email: data.email },
    );
    if (!verified.ok) return { ok: false as const, error: verified.error || "Registration could not be verified." };
    return {
      ok: true as const,
      uploads: data.files.map((file) => ({ name: file.name, contentType: file.type || "application/octet-stream" })),
    };
  });

const submitSchema = verifySchema.extend({
  project: submissionSchema,
  files: z.array(fileMetaSchema.extend({ path: z.string().min(1).max(400) })).max(MAX_FILES),
});

export const submitProject = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => submitSchema.parse(d))
  .handler(async ({ data }) => phpAppthonRequest<SubmissionResult>("/submissions/finalize", "POST", {
    code: data.code,
    demo: data.project.demo,
    acknowledged: true,
    files: data.files,
  }));
