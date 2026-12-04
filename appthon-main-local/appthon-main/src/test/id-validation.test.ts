import { describe, expect, it } from "vitest";
import { registrationStatusInputSchema, registrationsStatusInputSchema } from "@/lib/admin-panel.functions";
import { uuidShapeSchema } from "@/lib/id-validation";

describe("UUID-shaped database IDs", () => {
  it("accepts legacy IDs generated without UUID version and variant bits", () => {
    expect(uuidShapeSchema.safeParse("123e4567-e89b-02d3-0456-426614174000").success).toBe(true);
  });

  it("rejects IDs that do not have the canonical UUID layout", () => {
    expect(uuidShapeSchema.safeParse("not-a-uuid").success).toBe(false);
  });

  it.each(["pending", "approved", "rejected"] as const)(
    "accepts legacy IDs for the %s registration status",
    (status) => {
      expect(registrationStatusInputSchema.safeParse({
        id: "123e4567-e89b-02d3-0456-426614174000",
        status,
      }).success).toBe(true);
    },
  );

  it("accepts supported statuses in bulk registration status updates", () => {
    expect(registrationsStatusInputSchema.safeParse({
      ids: ["123e4567-e89b-02d3-0456-426614174000"],
      status: "approved",
    }).success).toBe(true);
  });

  it("rejects the removed shortlist status", () => {
    expect(registrationStatusInputSchema.safeParse({
      id: "123e4567-e89b-02d3-0456-426614174000",
      status: "shortlisted",
    }).success).toBe(false);
    expect(registrationsStatusInputSchema.safeParse({
      ids: ["123e4567-e89b-02d3-0456-426614174000"],
      status: "shortlisted",
    }).success).toBe(false);
  });

  it("rejects duplicate IDs in bulk registration status updates", () => {
    const id = "123e4567-e89b-02d3-0456-426614174000";
    expect(registrationsStatusInputSchema.safeParse({
      ids: [id, id],
      status: "approved",
    }).success).toBe(false);
  });
});
