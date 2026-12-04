import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — Appthon" },
      { name: "description", content: "How Appthon collects, uses and protects registration and submission data." },
      { property: "og:title", content: "Privacy — Appthon" },
      { property: "og:description", content: "How Appthon collects, uses and protects registration and submission data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Privacy,
});

const SECTIONS = [
  { t: "What we collect", b: "For both team members: full name, email, mobile number, college, department, year of study, city and state. For the project: title, problem statement, description, innovation, technology, development stage and optional links. At submission: your project details, links and up to five supporting files." },
  { t: "Why we collect it", b: "To verify eligibility, run the competition, contact teams about their registration and submission, evaluate projects and issue prizes and certificates." },
  { t: "Who sees it", b: "Only organisers signed in with an admin account can view registrations. Judges can view submitted projects to score them. Your details are not shown publicly." },
  { t: "Files & links", b: "Uploaded files go to private storage that cannot be opened by the public; organisers and judges view them through short-lived links. Files must be PDF, DOC, DOCX, PPT, PPTX, ZIP, PNG, JPG, JPEG, MP4 or MOV, at most 10 MB each and 5 per team. Links you submit should be ones you're happy for judges to open." },
  { t: "How long we keep it", b: "Data is kept for running this edition of the competition. The organisers have not published a fixed retention period; contact them to ask about removing your data." },
  { t: "Your consent", b: "By ticking the consent box when you register, the Team Leader confirms that both members agree to the rules and to their data being used as described here." },
  { t: "Security", b: "Registration and submission requests are validated on the server, which also blocks duplicate registrations and repeat submissions. The database enforces row-level access rules so that only authorised organisers and judges can read stored records. Admin access requires a signed-in account with an admin role." },
];

function Privacy() {
  return (
    <SiteLayout>
      <PageHero eyebrow="Privacy" title={<>Your data, <em className="text-primary">plainly explained.</em></>} />
      <section className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-16">
        <ol className="space-y-12">
          {SECTIONS.map((s, i) => (
            <li key={s.t}>
              <p className="eyebrow text-primary">{String(i + 1).padStart(2, "0")}</p>
              <h2 className="mt-2 font-display text-3xl">{s.t}</h2>
              <p className="mt-3 text-muted-foreground">{s.b}</p>
            </li>
          ))}
        </ol>
      </section>
    </SiteLayout>
  );
}
