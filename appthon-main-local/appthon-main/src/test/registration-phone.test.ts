import { describe, expect, it } from "vitest";
import { registrationSchema } from "@/lib/registration";

function registrationWithPhones(leaderPhone: string, partnerPhone: string) {
  const person = (phone: string) => ({
    name: "Student",
    email: `${phone}@example.edu`,
    phone,
    college: "Example College",
    degree: "B.Tech",
    department: "Computer Science",
    year: "1st Year",
    city: "Mangalore",
    state: "Karnataka",
    ugEligible: true,
  });

  return {
    leader: person(leaderPhone),
    partner: person(partnerPhone),
    project: {
      title: "Example Project",
      problem: "This is a sufficiently detailed problem statement.",
      description: "A project description.",
      innovation: "An innovative approach.",
      technology: "TypeScript",
      stage: "Idea",
      demo: "",
    },
    rulesAccepted: true,
    consent: true,
  };
}

describe("registration phone numbers", () => {
  it("accepts exactly 10 digits for both participants", () => {
    expect(
      registrationSchema.safeParse(registrationWithPhones("9876543210", "9123456780")).success,
    ).toBe(true);
  });

  it.each(["987654321", "98765432101", "+919876543210", "98765 43210"])(
    "rejects a phone number that is not exactly 10 digits: %s",
    (phone) => {
      expect(
        registrationSchema.safeParse(registrationWithPhones(phone, "9123456780")).success,
      ).toBe(false);
    },
  );
});
