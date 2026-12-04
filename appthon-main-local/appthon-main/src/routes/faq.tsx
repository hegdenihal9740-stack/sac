import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Appthon" },
      { name: "description", content: "Answers to common questions about registering, submitting and judging at Appthon." },
      { property: "og:title", content: "FAQ — Appthon" },
      { property: "og:description", content: "Answers to common questions about registering, submitting and judging at Appthon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Faq,
});

const FAQ: { q: string; a: ReactNode }[] = [
  { q: "Who can participate in Appthon?", a: "Students currently enrolled in undergraduate (UG) degree programmes, in teams of exactly two: one Team Leader and one Team Member." },
  { q: "How do I register?", a: <>The Team Leader fills in the <Link to="/register" className="text-primary underline underline-offset-4">registration form</Link> with both members' details and the project idea. You receive a registration ID on screen — keep it safe.</> },
  { q: "Can I register more than once?", a: "No. Each team registers once, and each person can belong to one team only. Duplicate registrations are blocked and can lead to disqualification." },
  { q: "What do I submit, and by when?", a: <>Your project title, description, demo and video links, and up to 5 supporting files (PDF, DOC, PPT, ZIP, images or video, max 10 MB each) through the <Link to="/submit" className="text-primary underline underline-offset-4">Submit</Link> page before the submission deadline shown on the Schedule.</> },
  { q: "How are projects evaluated?", a: <>Each project is scored out of 100 by at least two judges across seven criteria: Social Impact and Relevance (25), Innovation and Originality (15), Problem-solving Effectiveness (15), Functional Application (15), UI/UX and User Experience (10), Technical Implementation (10) and Presentation and Scalability (10). Shortlisted teams present live in the final round. See the <Link to="/rules" hash="evaluation" className="text-primary underline underline-offset-4">Rulebook</Link>.</> },
  { q: "Do all participants get certificates?", a: "Participation certificates are issued to participants with a valid submission. Disqualified teams forfeit prizes and certificates." },
  { q: "Can I change my project after registering?", a: "Your final project is what you submit on the Submit page, and each team can submit once. Team composition cannot change after the submission deadline without coordinator approval." },
  { q: "Who do I contact for help?", a: <>The faculty and student coordinators listed on the <Link to="/contact" className="text-primary underline underline-offset-4">Contact</Link> page.</> },
  { q: "Is my data safe?", a: <>Your registration is stored in a protected database that only signed-in organisers can read, and uploaded files go to private storage. Read the <Link to="/privacy" className="text-primary underline underline-offset-4">Privacy</Link> page for details.</> },
];

function Faq() {
  return (
    <SiteLayout>
      <PageHero eyebrow="FAQ" title={<>Questions, <em className="text-primary">answered.</em></>} />
      <section className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-16">
        <Accordion type="single" collapsible className="border-t border-border">
          {FAQ.map((f, i) => (
            <AccordionItem key={f.q} value={`q${i}`}>
              <AccordionTrigger className="py-5 text-left text-lg font-medium hover:no-underline">
                <span className="flex gap-4"><span className="eyebrow pt-1.5 text-primary">{String(i + 1).padStart(2, "0")}</span>{f.q}</span>
              </AccordionTrigger>
              <AccordionContent className="pb-6 pl-10 text-base text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <p className="mt-12 text-muted-foreground">Still unsure? <Link to="/contact" className="font-medium text-primary underline underline-offset-4">Contact the organisers</Link>.</p>
      </section>
    </SiteLayout>
  );
}
