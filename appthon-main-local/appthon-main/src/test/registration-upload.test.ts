import { describe, expect, it } from "vitest";
import { registrationUploadSchema } from "@/lib/competition.functions";

describe("registration document upload validation", () => {
  it("allows retrying a single document after another upload succeeded", () => {
    expect(registrationUploadSchema.safeParse({
      code: "APX-ABC234",
      email: "leader@example.com",
      files: [{ role: "leader-id", name: "college-id.jpg", size: 1024, type: "image/jpeg" }],
    }).success).toBe(true);
  });
});
