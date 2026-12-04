import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Rocket, Timer, MessagesSquare, Award, Users } from "lucide-react";
import { SiteLayout, PageHero, SectionHead } from "@/components/site/SiteLayout";
import { TiltCard } from "@/components/site/TiltCard";
import { Reveal } from "@/components/site/Reveal";
import { settingsQuery } from "@/lib/public-data";
import { show } from "@/lib/content";
import aboutStudents from "@/assets/about-students-building.jpg";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Appthon" },
      { name: "description", content: "What Appthon is, who runs it and why students take part." },
      { property: "og:title", content: "About — Appthon" },
      { property: "og:description", content: "What Appthon is, who runs it and why students take part." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  component: About,
});

const WHY = [
  { icon: Rocket, t: "Ship a real product.", d: "Leave with a working application you built from scratch, not just a slide deck." },
  { icon: Timer, t: "Learn under a deadline.", d: "One month forces focus: scope, build, test and decide like a real product team." },
  { icon: MessagesSquare, t: "Get feedback that matters.", d: "Judges score your work on seven clear criteria and question you on how it works." },
  { icon: Award, t: "Earn recognition.", d: "Compete for First and Second Prize; every valid submission earns a certificate." },
  { icon: Users, t: "Meet your people.", d: "Work closely with a partner and meet other students who build things." },
];

function About() {
  const { data: s } = useSuspenseQuery(settingsQuery);
  return (
    <SiteLayout>
      <PageHero eyebrow="About Appthon" title={<>A month to turn an idea into <em className="text-primary">something that helps.</em></>} intro="Appthon is a student application-building competition focused on solving real-world social problems. Teams of two design, build and present a working application in one month." />
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-12 sm:px-8 sm:py-20 lg:grid-cols-2 lg:items-center">
        <div>
          <SectionHead eyebrow="The journey" title={<>Idea → Application → <em className="text-primary">Impact</em> → Recognition</>} />
          <ol className="mt-8 space-y-5">
            {["Spot a real social problem and shape an idea around the people it affects.", "Build an original, working application with your partner over one month.", "Show how it changes something for its users — the heaviest-weighted criterion.", "Present to the judges and compete for recognition."].map((t, i) => (
              <li key={t} className="flex gap-4"><span className="font-display text-3xl italic text-primary/50">{i + 1}</span><p className="pt-1.5 text-muted-foreground">{t}</p></li>
            ))}
          </ol>
        </div>
        <div className="relative px-4 py-6 sm:px-6">
          <div aria-hidden className="absolute inset-6 -z-10 rounded-[2rem] bg-primary/30 blur-3xl" />
          <TiltCard className="rounded-[2rem]" max={6}>
            <div className="overflow-hidden rounded-[2rem] border border-border bg-card p-2 shadow-2xl">
              <div className="flex items-center gap-1.5 px-3 pb-2 pt-1">
                <span className="size-2.5 rounded-full bg-primary/60" /><span className="size-2.5 rounded-full bg-primary/35" /><span className="size-2.5 rounded-full bg-primary/20" />
                <span className="ml-3 truncate font-mono text-xs text-muted-foreground">your-app.appthon</span>
              </div>
              <img src={aboutStudents} alt="Two students building an application together at one laptop" width={1440} height={1088} loading="lazy" className="aspect-[4/5] w-full rounded-[1.5rem] object-cover object-center" />
            </div>
          </TiltCard>
          <div className="absolute -left-1 bottom-12 flex items-center gap-2 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-xl backdrop-blur sm:-left-4">
            <Users className="size-5 text-primary" aria-hidden />
            <div><p className="font-display text-lg leading-none">2</p><p className="text-xs text-muted-foreground">builders per team</p></div>
          </div>
          <div className="absolute -right-1 top-14 flex items-center gap-2 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-xl backdrop-blur sm:-right-4">
            <Timer className="size-5 text-primary" aria-hidden />
            <div><p className="font-display text-lg leading-none">1 month</p><p className="text-xs text-muted-foreground">idea to launch</p></div>
          </div>
        </div>
      </section>
      <section className="bg-lavender">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-20">
          <SectionHead eyebrow="Organised by" title={show(s.institution)} intro={s.address ? s.address : "Institution details will be published by the organisers."} />
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-20">
        <SectionHead eyebrow="Why participate" title={<>Five reasons to <em className="text-primary">build with us.</em></>} />
        <ul className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {WHY.map((w, i) => (
            <Reveal as="li" key={w.t} delay={i * 70} className="border-t border-border pt-6">
              <w.icon className="size-5 text-primary" aria-hidden />
              <h3 className="mt-3 font-display text-2xl">{w.t}</h3>
              <p className="mt-2 text-muted-foreground">{w.d}</p>
            </Reveal>
          ))}
        </ul>
        <Link to="/register" className="mt-14 inline-flex h-12 items-center rounded-full bg-primary px-7 font-medium text-primary-foreground hover:bg-primary/90">Register your team</Link>
      </section>
    </SiteLayout>
  );
}
