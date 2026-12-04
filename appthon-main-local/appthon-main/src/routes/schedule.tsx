import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { settingsQuery } from "@/lib/public-data";
import { SCHEDULE, show, showDate, TBA, VENUE_DIRECTIONS_URL } from "@/lib/content";

export const Route = createFileRoute("/schedule")({
  head: () => ({
    meta: [
      { title: "Schedule — Appthon" },
      { name: "description", content: "Key dates for Appthon, from registration to the award ceremony." },
      { property: "og:title", content: "Schedule — Appthon" },
      { property: "og:description", content: "Key dates for Appthon, from registration to the award ceremony." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  component: Schedule,
});

function Schedule() {
  const { data: s } = useSuspenseQuery(settingsQuery);
  return (
    <SiteLayout>
      <PageHero eyebrow="Schedule" title={<>Seven milestones. <em className="text-primary">One month of building.</em></>} intro="Dates are confirmed by the organisers and update here automatically as they are published.">
        <dl className="mt-10 grid gap-px overflow-hidden rounded-lg border border-lavender-deep bg-lavender-deep sm:grid-cols-3">
          {([["Event date", showDate(s.eventDate)], ["Event and reporting time", show(s.eventTime)], ["Venue", show(s.venue), VENUE_DIRECTIONS_URL]] as const).map(([k, v, href]) => (
            <div key={k} className="bg-card px-5 py-4">
              <dt className="eyebrow text-muted-foreground">{k}</dt>
              <dd className="mt-1 font-medium">{href ? <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-primary">{v}</a> : v}</dd>
            </div>
          ))}
        </dl>
      </PageHero>
      <section className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-20">
        <ol className="relative border-l border-lavender-deep pl-8 sm:pl-10">
          {SCHEDULE.map((m, i) => {
            const v = showDate(s[m.key]);
            return (
              <li key={m.key} className="relative pb-12 last:pb-0">
                <span aria-hidden className={`absolute -left-[2.55rem] top-1 size-4 rounded-full border-2 sm:-left-[3.05rem] ${v === TBA ? "border-lavender-deep bg-background" : "border-primary bg-primary"}`} />
                <p className="eyebrow text-primary">Milestone {String(i + 1).padStart(2, "0")}</p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl">{m.title}</h2>
                <p className="mt-1 font-medium">{v}</p>
                <p className="mt-2 text-muted-foreground">{m.text}</p>
              </li>
            );
          })}
        </ol>
      </section>
    </SiteLayout>
  );
}
