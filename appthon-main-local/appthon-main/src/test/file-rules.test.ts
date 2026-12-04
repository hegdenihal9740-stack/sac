import { describe, expect, it } from "vitest";
import { fileProblem, finalSubmissionSchema } from "@/lib/registration";

const MB = 1024 * 1024;
const f = { name: "a.pdf", size: 100, type: "application/pdf", path: "x/a.pdf" };

describe("submission file rules", () => {
  it("accepts a PDF under 10 MB", () => expect(fileProblem("deck.pdf", 2 * MB, "application/pdf")).toBeNull());
  it("rejects files over 10 MB", () => expect(fileProblem("deck.pdf", 10 * MB + 1)).not.toBeNull());
  it("rejects unsupported formats", () => expect(fileProblem("app.exe", 100)).not.toBeNull());
  it("rejects a mismatched MIME type", () => expect(fileProblem("deck.pdf", 100, "application/x-msdownload")).not.toBeNull());
  it("rejects a sixth file", () =>
    expect(finalSubmissionSchema.safeParse({ code: "APX-ABC234", demo: "", acknowledged: true, files: Array(6).fill(f) }).success).toBe(false));
  it("requires at least one file", () =>
    expect(finalSubmissionSchema.safeParse({ code: "APX-ABC234", demo: "", acknowledged: true, files: [] }).success).toBe(false));
  it("requires the acknowledgement", () =>
    expect(finalSubmissionSchema.safeParse({ code: "APX-ABC234", demo: "", acknowledged: false, files: [f] }).success).toBe(false));
  it("allows an empty demo link", () =>
    expect(finalSubmissionSchema.safeParse({ code: "APX-ABC234", demo: "", acknowledged: true, files: [f] }).success).toBe(true));
});
