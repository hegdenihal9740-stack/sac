import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/lib/content";
import { buildRegistrationConfirmationMessages } from "@/lib/registration-email";

const registration = {
  id: "registration-1",
  code: "APX-ABC234",
  projectTitle: "Clean Water Finder",
  leader: { name: "Anu Nair", email: "anu@example.edu" },
  partner: { name: "Ravi Das", email: "ravi@example.edu" },
};

describe("registration confirmation messages", () => {
  it("queues a personalized event and procedure confirmation for both registered members", () => {
    const messages = buildRegistrationConfirmationMessages(registration, "https://appthon.example", {
      ...DEFAULT_SETTINGS,
      eventTime: "9:00 AM–4:00 PM",
    });

    expect(messages).toHaveLength(2);
    expect(messages.map((message) => message.to_email)).toEqual([
      "anu@example.edu",
      "ravi@example.edu",
    ]);
    expect(messages[0]?.body).toContain("Hello Anu Nair");
    expect(messages[1]?.body).toContain("Hello Ravi Das");
    for (const message of messages) {
      expect(message.body).toContain("APX-ABC234");
      expect(message.body).toContain("Clean Water Finder");
      expect(message.body).toContain("Event date: 18 December 2026");
      expect(message.body.match(/18 December 2026/g)).toHaveLength(1);
      expect(message.body).toContain("9:00 AM–4:00 PM");
      expect(message.body).toContain("Sree Sankaracharya Institute of Advanced Skills, Mangalore");
      expect(message.body).toContain("10 minutes total for the final presentation, demo and Q&A");
      expect(message.body).toContain("https://appthon.example/rules");
      expect(message.body).toContain("https://appthon.example/schedule");
    }
  });

  it("labels event timing as to be announced until organizers set it", () => {
    const messages = buildRegistrationConfirmationMessages(registration, "https://appthon.example");

    expect(messages[0]?.body).toContain("Event and reporting time: To be announced");
    expect(messages[0]?.body).toContain("Exact check-in and session timings are not announced yet");
  });
});
