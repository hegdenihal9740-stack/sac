import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowDown, Award, Medal, ScrollText, Trophy, Zap, Users, Rocket } from "lucide-react";
import { Marquee } from "@/components/site/Arena";
import { HeroArena } from "@/components/site/HeroArena";
import { SiteLayout, SectionHead } from "@/components/site/SiteLayout";
import { Reveal } from "@/components/site/Reveal";
import { TiltCard } from "@/components/site/TiltCard";
import { AnnouncementList } from "@/components/site/Announcements";
import { announcementsQuery, settingsQuery } from "@/lib/public-data";
import { show, showDate, VENUE_DIRECTIONS_URL } from "@/lib/content";
import stageIdea from "@/assets/stage-idea-realistic.jpg";
import stageApp from "@/assets/stage-build-realistic.jpg";
import stageWin from "@/assets/stage-win-realistic.jpg";
import socialImg from "@/assets/social-impact-student-group.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Appthon — Your idea. Your application. Your chance to win." },
      { name: "description", content: "A one-month student application-building challenge where teams build apps that tackle a real-world social problem." },
      { property: "og:title", content: "Appthon — Your idea. Your application. Your chance to win." },
      { property: "og:description", content: "A one-month student application-building challenge focused on social impact." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(settingsQuery), context.queryClient.ensureQueryData(announcementsQuery)]);
  },
  component: Home,
});

const STAGES = [
  {
    n: "01",
    label: "Stage 01 — Your idea",
    title: "Your idea.",
    img: stageIdea,
    alt: "Two university students sketching app wireframes together at a sunny campus table",
    tone: "idea",
    text: "It starts on paper: a problem you've seen, a sketch, a sticky note. Pick a real social problem worth solving.",
    note: "start messy",
  },
  {
    n: "02",
    label: "Stage 02 — Your application",
    title: "Your application.",
    img: stageApp,
    alt: "Two university students testing their app on a laptop and smartphone",
    tone: "build",
    text: "Turn that idea into something real. Design, build and develop a functional technology product.",
    note: "build it real",
  },
  {
    n: "03",
    label: "Stage 03 — Your chance to win",
    title: "Your chance to win.",
    img: stageWin,
    alt: "Two university students celebrating together with a golden competition trophy",
    tone: "win",
    text: "Present what you've built, demonstrate your impact and earn recognition for your work.",
    note: "own the room",
  },
];

function Home() {
  const { data: s } = useSuspenseQuery(settingsQuery);
  return (
    <SiteLayout>
      <HeroArena regClose={s["regClose"]} meta={[["Registration", showDate(s["regOpen"])], ["Event Date", showDate(s["eventDate"])], ["Venue", show(s["venue"]), VENUE_DIRECTIONS_URL]] as const} />
      <Marquee items={["Build for impact", "Teams of two", "One month", "Live finale", "Win big", "Code · Design · Pitch"]} />


      {/* Prizes */}
      <section className="relative border-y border-border bg-ink/60">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-20 lg:py-28">
          <SectionHead eyebrow="Recognition" title="Rewards" />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { icon: Award, t: "First Prize", v: show(s.firstPrize), big: true, amount: true },
              { icon: Medal, t: "Second Prize", v: show(s.secondPrize), big: false, amount: true },
              { icon: ScrollText, t: "Certificates", v: "For every participant with a valid submission", big: false, amount: false },
            ].map((p, i) => (
              <Reveal key={p.t} delay={i * 120} className="group">
              <TiltCard className={`podium-rise flex h-full min-h-[15rem] flex-col overflow-hidden rounded-3xl p-8 ${p.big
                ? "bg-gradient-to-br from-amber-100 via-amber-50 to-white ring-2 ring-amber-400/60 shine"
                : p.amount
                  ? "bg-gradient-to-br from-slate-300 via-slate-200 to-slate-100 border border-slate-400 ring-2 ring-slate-400/60"
                  : "holo dot-grid border border-border/70"}`}>
                <span
                  aria-hidden
                  className={`absolute -right-10 top-6 rotate-45 px-12 py-1 text-xs font-bold uppercase tracking-widest ${
                    p.big ? "bg-gold-shift text-amber-950" : "bg-neon text-primary-foreground"
                  }`}
                >
                  {p.big ? "Champion" : "Award"}
                </span>
                <span
                  className={`float-y inline-flex size-14 items-center justify-center rounded-2xl ${
                    p.big ? "bg-amber-400 text-amber-950" : p.amount ? "bg-slate-400 text-slate-950" : "bg-secondary text-primary"
                  }`}
                  style={{ animationDelay: `${i * -2}s` }}
                >
                  <p.icon className="size-7" aria-hidden />
                </span>
                <h3 className="mt-6 font-display text-2xl">{p.t}</h3>
                <p className={p.amount
                  ? `mt-auto pt-3 font-display font-bold ${p.big ? "text-4xl text-amber-700" : "text-3xl text-neon"}`
                  : "mt-auto pt-3 font-medium text-foreground"}
                >
                  {p.v}
                </p>
              </TiltCard>
              </Reveal>
            ))}
          </div>
          <Link to="/prizes" className="mt-10 inline-flex items-center gap-2 font-medium text-primary underline-offset-4 hover:underline">See prize details <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
      </section>

      {/* Journey */}
      <section id="journey" className="relative">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-20 lg:py-28">
          <SectionHead eyebrow="Level up" title={<>Three stages. <em>One champion.</em></>} intro="Every great product starts as a scribble. Here's how yours becomes a winner." />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STAGES.map((st, i) => (
              <Reveal key={st.n} delay={i * 120} className="group h-full">
                <TiltCard className={`journey-card journey-${st.tone} h-full rounded-lg`}>
                  <div className="journey-card-header flex items-center justify-between px-5 pb-4 pt-5">
                    <span className="journey-level font-mono text-xs font-semibold">STAGE {st.n}</span>
                    <span aria-hidden className="journey-card-mark"><span /> APPTHON</span>
                  </div>
                  <div className="journey-art relative mx-3">
                    <span aria-hidden className="journey-tape" />
                    <div className="overflow-hidden rounded-sm">
                    <img src={st.img} alt={st.alt} width={1448} height={1086} loading="lazy" className="journey-picture aspect-[4/5] w-full object-cover" />
                    </div>
                    <span aria-hidden className="journey-sticker absolute -bottom-3 right-3 font-hand">{st.note} <ArrowRight className="size-4" /></span>
                  </div>
                  <div className="relative px-6 pb-7 pt-6">
                    <div className="mb-4 flex items-center gap-2" aria-hidden>
                      {[0, 1, 2].map((step) => <span key={step} className={`journey-progress ${step <= i ? "journey-progress-active" : ""}`} />)}
                      <span className="ml-auto font-mono text-xs text-muted-foreground">{st.n} / 03</span>
                    </div>
                    <h3 className="font-display text-xl leading-snug">{st.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{st.text}</p>
                  </div>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Competition steps */}
      <section className="relative border-y border-border bg-ink/60">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-20 lg:py-28">
          <SectionHead eyebrow="The competition" title={<>From idea to <em>impact.</em></>} intro="Four steps take your team from a problem worth solving to a product worth presenting." />
          <ol className="relative mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <Reveal className="absolute inset-x-0 top-8 hidden lg:block"><span aria-hidden className="draw-line block h-0.5 bg-neon" /></Reveal>
            {[
              { icon: Users, t: "Register your team", d: "The Team Leader registers both members and the project idea.", k: "Registration closes", v: showDate(s.regClose) },
              { icon: Zap, t: "Build for a month", d: "Design and develop an original application on the Social Impact theme.", k: "Build period", v: "One month" },
              { icon: Rocket, t: "Submit your project", d: "Verify with your registration ID and upload your links and documents.", k: "Submission deadline", v: showDate(s.submissionDeadline) },
              { icon: Trophy, t: "Present & win", d: "Shortlisted teams present live to the judges.", k: "Final presentation", v: showDate(s.finalDate) },
            ].map((c, i) => (
              <Reveal as="li" key={c.t} delay={i * 150} className="group relative flex h-full flex-col items-start">
                <span className="relative z-10 flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground glow transition duration-500 group-hover:rotate-[360deg] group-hover:rounded-full">
                  <span aria-hidden className="pulse-ring absolute inset-0 rounded-2xl border-2 border-primary" />
                  <c.icon className="size-7" aria-hidden />
                </span>
                <TiltCard className="deck sweep mt-5 flex flex-1 flex-col rounded-2xl bg-card p-6">
                  <span aria-hidden className="num-outline pointer-events-none absolute bottom-2 right-3 text-7xl">{i + 1}</span>
                  <span className="font-mono text-xs text-accent">STEP 0{i + 1}</span>
                  <h3 className="mt-2 text-lg font-semibold">{c.t}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{c.d}</p>
                  <p className="mt-auto pt-5 border-t border-border eyebrow text-muted-foreground">{c.k}</p>
                  <p className="mt-1 text-sm font-medium text-primary">{c.v}</p>
                </TiltCard>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Social impact */}
      <section id="social-impact" className="scroll-mt-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-12 sm:px-8 sm:py-20 lg:grid-cols-2 lg:items-center lg:py-28">
          <div>
            <SectionHead eyebrow="The theme" title={<>One theme. <em>Meaningful change.</em></>} />
            <p className="mt-6 text-lg text-muted-foreground">
              Every team builds an application that addresses a real-world social problem — in health, education, access, safety, the environment or your own local community. The judges look first at who benefits and how meaningful that change is.
            </p>
            <ul className="mt-8 space-y-3">
              {["Open to students currently enrolled in undergraduate (UG) degree programmes.", "Teams of exactly two: one Team Leader and one Team Member.", "One project per team, built new for this event."].map((t) => (
                <li key={t} className="flex gap-3"><span aria-hidden className="mt-1 text-primary">✦</span>{t}</li>
              ))}
            </ul>
            <Link to="/register" className="mt-10 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 font-semibold text-primary-foreground transition hover:-translate-y-0.5 hover:glow">
              Register Now <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <Reveal className="relative">
            <div className="neon-border rounded-2xl p-1.5">
              <img src={socialImg} alt="Three different university students collaborating on a social impact app at a bright campus makerspace" width={1448} height={1086} loading="lazy" className="aspect-[4/5] w-full rounded-xl object-cover" />
            </div>
            <p aria-hidden className="absolute -bottom-6 right-6 rotate-[-4deg] font-hand text-3xl text-accent">real people, real problems</p>
          </Reveal>
        </div>
      </section>

      {/* Announcements */}
      <section>
        <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-20 lg:py-24">
          <SectionHead eyebrow="Notice board" title={<>Latest <em>updates</em></>} />
          <div className="mt-10"><AnnouncementList /></div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-5 pb-24 sm:px-8">
        <div className="neon-border relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-card px-6 py-12 text-center sm:py-20">
          <div aria-hidden className="arena-blob left-1/2 top-0 size-80 -translate-x-1/2 bg-primary/40" />
          <h2 className="relative font-display display-lg">Have an idea? <span className="text-neon">Build it here.</span></h2>
          <p className="relative mx-auto mt-4 max-w-xl text-muted-foreground">Grab a partner, pick a problem and show the judges what you can ship.</p>
          <div className="relative mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/register" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-8 font-semibold text-primary-foreground transition hover:-translate-y-0.5 hover:glow">Register Now <ArrowRight className="size-4" aria-hidden /></Link>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

