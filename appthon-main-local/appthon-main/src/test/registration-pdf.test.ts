import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { appendRegistrationPhotosPdf, createRegistrationsPdf } from "@/lib/registration-pdf";
import { testRegistrations } from "./admin-fixtures";

describe("registration PDF export", () => {
  it("creates a downloadable PDF with project and submission details", () => {
    const pdf = createRegistrationsPdf(testRegistrations.slice(0, 1), new Set());
    const content = Buffer.from(pdf).toString("latin1");

    expect(content.startsWith("%PDF-")).toBe(true);
    expect(content).toContain("Test Project One");
    expect(content).toContain("Not submitted yet");
  });

  it("adds uploaded registration photos as image pages", async () => {
    const original = createRegistrationsPdf(testRegistrations.slice(0, 1), new Set());
    const png = Uint8Array.from(
      atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="),
      (character) => character.charCodeAt(0),
    );
    const imageBytes = new ArrayBuffer(png.byteLength);
    new Uint8Array(imageBytes).set(png);

    const combined = await appendRegistrationPhotosPdf(original, [{
      registrationCode: "APX-TEST01",
      label: "Team leader photo",
      mimeType: "image/png",
      bytes: imageBytes,
    }]);
    const originalPdf = await PDFDocument.load(original);
    const combinedPdf = await PDFDocument.load(combined);

    expect(combinedPdf.getPageCount()).toBe(originalPdf.getPageCount() + 1);
  });
});
