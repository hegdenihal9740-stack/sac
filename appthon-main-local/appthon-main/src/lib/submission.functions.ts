import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { codeSchema, fileMetaSchema, fileProblem, finalSubmissionSchema, MAX_FILES } from "./registration";
import { phpAppthonRequest } from "./php-api.server";

type LookupResult =
  | { ok: true; team: { code: string; leaderName: string; partnerName: string; college: string; partnerCollege: string; title: string }; submitted: { at: string; fileCount: number } | null }
  | { ok: false; error: string };
type FinalizeResult =
  | { ok: true; receipt: { id: string; code: string; leaderName: string; partnerName: string; title: string; submittedAt: string; fileCount: number } }
  | { ok: false; error: string };

export const lookupRegistration = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => codeSchema.parse(d))
  .handler(({ data }) => phpAppthonRequest<LookupResult>("/submissions/lookup", "POST", data));

export const prepareSubmissionUploads = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => codeSchema.extend({ files: z.array(fileMetaSchema).min(1).max(MAX_FILES) }).parse(d))
  .handler(async ({ data }) => {
    for (const file of data.files) {
      const problem = fileProblem(file.name, file.size, file.type);
      if (problem) return { ok: false as const, error: problem };
    }
    const result = await phpAppthonRequest<LookupResult>(
      "/submissions/lookup",
      "POST",
      { code: data.code },
    );
    if (!result.ok) return { ok: false as const, error: result.error || "Registration could not be verified." };
    if (result.submitted) return { ok: false as const, error: "This team has already submitted its final project." };
    return {
      ok: true as const,
      uploads: data.files.map((file) => ({ name: file.name, contentType: file.type || "application/octet-stream" })),
    };
  });

export const finalizeSubmission = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => finalSubmissionSchema.parse(d))
  .handler(({ data }) => phpAppthonRequest<FinalizeResult>("/submissions/finalize", "POST", data));
