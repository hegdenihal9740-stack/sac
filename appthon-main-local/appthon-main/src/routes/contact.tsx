import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Mail, Phone, MapPin, Building2, User, Users } from "lucide-react";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { settingsQuery } from "@/lib/public-data";
import { show, VENUE_DIRECTIONS_URL } from "@/lib/content";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Appthon" },
      { name: "description", content: "Coordinator contacts for Appthon." },
      { property: "og:title", content: "Contact — Appthon" },
      { property: "og:description", content: "Coordinator contacts for Appthon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  component: Contact,
});

function Contact() {
  const { data: s } = useSuspenseQuery(settingsQuery);
  const rows = [
    { icon: Building2, k: "Institution", v: show(s.institution) },
    { icon: MapPin, k: "Address", v: show(s.address) },
    { icon: MapPin, k: "Venue", v: show(s.venue), href: VENUE_DIRECTIONS_URL },
    { icon: User, k: "Faculty coordinator", v: show(s.facultyCoordinator) },
    { icon: Phone, k: "Faculty phone", v: show(s.facultyPhone), href: s.facultyPhone ? `tel:${s.facultyPhone.replace(/\s/g, "")}` : undefined },
    { icon: Mail, k: "Contact email", v: show(s.contactEmail), href: s.contactEmail ? `mailto:${s.contactEmail}` : undefined },
    { icon: Users, k: "Student coordinators", v: show(s.studentCoordinators) },
    { icon: Phone, k: "Contact phone", v: show(s.contactPhone), href: s.contactPhone ? `tel:${s.contactPhone.replace(/\s/g, "")}` : undefined },
  ];
  return (
    <SiteLayout>
      <PageHero eyebrow="Contact" title={<>Talk to the <em className="text-primary">organisers.</em></>} intro="For questions about eligibility, registration or submissions, reach the coordinators below." />
      <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-16">
        <dl className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
          {rows.map((r) => (
            <div key={r.k} className="flex gap-4 bg-card p-6">
              <r.icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0">
                <dt className="eyebrow text-muted-foreground">{r.k}</dt>
                <dd className="mt-1 whitespace-pre-line break-words font-medium">{r.href ? <a href={r.href} target={r.href.startsWith("https://") ? "_blank" : undefined} rel={r.href.startsWith("https://") ? "noreferrer" : undefined} className="text-primary underline-offset-4 hover:underline">{r.v}</a> : r.v}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>
    </SiteLayout>
  );
}
