import { Link } from "@tanstack/react-router";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, Clock, GitBranch, Hand, IdCard, Mic, PartyPopper, ShieldAlert, Trophy, Users, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type WheelEvent } from "react";
import { Button } from "@/components/ui/button";
import { CRITERIA, MAX_TOTAL } from "@/lib/criteria";
import { DISQUALIFICATION, RULE_CHAPTERS } from "@/lib/content";
import { cn } from "@/lib/utils";

type Slide = { id: string; label: string; tone?: "dark"; body: ReactNode };

const PIE_COLORS = ["var(--rule-gold)", "var(--rule-violet)", "var(--rule-cyan)", "var(--rule-emerald)", "var(--rule-indigo)", "var(--rule-amber)", "var(--rule-crimson)"];

type Theme = { color: string; icon: LucideIcon; short: string; summary: string };
const THEMES: Record<string, Theme> = {
  cover: { color: "var(--primary)", icon: BookOpen, short: "Start", summary: "Read every card before registering — submitting means you agree." },
  eligibility: { color: "var(--rule-emerald)", icon: IdCard, short: "Eligibility", summary: "UG students in teams of exactly two must provide valid college ID cards." },
  team: { color: "var(--rule-indigo)", icon: Users, short: "Teams", summary: "Two members, one registration, one project — no swaps after the deadline." },
  originality: { color: "var(--rule-violet)", icon: GitBranch, short: "Code & AI", summary: "Build it new, credit libraries, and be able to explain every line — AI included." },
  submission: { color: "var(--rule-amber)", icon: Clock, short: "Deadlines", summary: "Submit before the deadline: max 5 files, 10 MB each, with a live demo link." },
  presentation: { color: "var(--rule-cyan)", icon: Mic, short: "Pitch", summary: "10 minutes total for presentation, demo and judges' questions." },
  evaluation: { color: "var(--rule-gold)", icon: Trophy, short: "Scoring", summary: `Scored out of ${MAX_TOTAL} by at least two judges.` },
  disqualification: { color: "var(--rule-crimson)", icon: ShieldAlert, short: "Violations", summary: "Break any of these and your team is out. Organisers' decision is final." },
  closing: { color: "var(--primary)", icon: PartyPopper, short: "Ready", summary: "All set — lock in your spot." },
};

const getTheme = (id?: string): Theme => (id && THEMES[id]) || (THEMES["cover"] as Theme);

function CardShell({ eyebrow, title, index, total, children, dark, theme, active }: { eyebrow: string; title: ReactNode; index: number; total: number; children: ReactNode; dark?: boolean; theme: Theme; active: boolean }) {
  const Icon = theme.icon;
  return (
    <div
      style={{ "--rule": theme.color } as CSSProperties}
      className={cn(
        "relative flex h-[clamp(380px,calc(100vh_-_195px),660px)] flex-col overflow-hidden rounded-3xl border p-4 transition-shadow duration-500 sm:p-5",
        dark ? "border-ink-foreground/20 bg-ink-foreground text-ink" : "border-border bg-card",
        active ? "shadow-[0_30px_60px_-25px_var(--rule)]" : "shadow-md",
      )}
    >
      <div aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-(--rule)" />
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-(--rule) opacity-20 blur-3xl" />
      <div className="relative flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-[color-mix(in_oklab,var(--rule)_15%,transparent)] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-(--rule)">
          <Icon className="size-3.5" /> {eyebrow}
        </span>
        <span className="font-mono text-xs opacity-60">{String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</span>
      </div>
      <div className="relative mt-3 flex flex-col gap-2 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-4">
        <h2 className="min-w-0 font-display text-xl leading-tight sm:text-4xl">{title}</h2>
        <span className="grid size-12 shrink-0 place-items-center self-end rounded-2xl bg-(--rule) text-primary-foreground shadow-lg sm:size-14 sm:self-auto">
          <Icon className="size-6 sm:size-7" />
        </span>
      </div>
      <p className={cn("relative mt-3 rounded-xl border-l-4 border-(--rule) px-4 py-2 text-sm font-medium", dark ? "bg-ink/10" : "bg-[color-mix(in_oklab,var(--rule)_8%,transparent)]")}>
        {theme.summary}
      </p>
      <div className="no-scrollbar relative mt-3 min-h-0 flex-1 overflow-y-auto pr-1">{children}</div>
    </div>
  );
}

const slides: Slide[] = [
  { id: "cover", label: "Start", body: (
    <div className="space-y-4">
      <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">Read these before you register. By submitting, you agree to every rule here. Organisers’ decisions on eligibility and disqualification are final.</p>
      <p className="flex items-center gap-2 font-hand text-xl text-primary">
        <span aria-hidden className="swipe-hint inline-grid size-8 shrink-0 place-items-center rounded-full border border-primary/30 bg-[color-mix(in_oklab,var(--primary)_10%,transparent)]">
          <Hand className="size-4" />
        </span>
        Swipe to read the rules <ArrowRight className="size-4" />
      </p>
    </div>
  ) },
  ...RULE_CHAPTERS.map((ch) => ({ id: ch.id, label: ch.title, body: (
    <ol className={cn("grid gap-x-6 gap-y-2.5", ch.items.length >= 5 && "lg:grid-cols-2")}>
      {ch.items.map((it, i) => (
        <li key={i} className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-start gap-2.5 text-[0.8rem] leading-snug sm:text-sm">
          <span className="grid h-6 w-9 place-items-center rounded-full bg-[color-mix(in_oklab,var(--rule)_14%,transparent)] font-mono text-[0.6rem] text-(--rule)">{ch.num}.{i + 1}</span>
          <span>{it}</span>
        </li>
      ))}
    </ol>
  ) })),
  { id: "evaluation", label: "Evaluation", body: (
    <div>
      <div className="grid items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div className="relative mx-auto size-36 shrink-0 rounded-full sm:size-44" role="img" aria-label={`Score split out of ${MAX_TOTAL}`}
          style={{ background: `conic-gradient(${CRITERIA.map((c, i) => { const start = CRITERIA.slice(0, i).reduce((s, x) => s + x.max, 0); return `${PIE_COLORS[i]} ${(start / MAX_TOTAL) * 360}deg ${((start + c.max) / MAX_TOTAL) * 360}deg`; }).join(", ")})` }}>
          {CRITERIA.map((c, i) => { const start = CRITERIA.slice(0, i).reduce((s, x) => s + x.max, 0); const a = ((start + c.max / 2) / MAX_TOTAL) * 2 * Math.PI; return (
            <span key={c.key} aria-hidden className="absolute -translate-x-1/2 -translate-y-1/2 font-mono text-[0.6rem] font-bold text-white drop-shadow sm:text-[0.7rem]" style={{ left: `${50 + 39 * Math.sin(a)}%`, top: `${50 - 39 * Math.cos(a)}%` }}>{Math.round((c.max / MAX_TOTAL) * 100)}%</span>
          ); })}
          <div className="absolute inset-[22%] grid place-items-center rounded-full bg-card text-center">
            <div><div className="font-display text-2xl leading-none sm:text-3xl">{MAX_TOTAL}</div><div className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">marks</div></div>
          </div>
        </div>
        <ol className="grid gap-1.5">
          {CRITERIA.map((c, i) => (
            <li key={c.key} className="grid grid-cols-[0.75rem_minmax(0,1fr)_auto] items-center gap-2 text-[0.78rem] font-medium">
              <span aria-hidden className="size-3 rounded-sm" style={{ background: PIE_COLORS[i] }} />
              <span className="min-w-0">{c.title}</span>
              <span className="font-mono text-xs">{c.max}</span>
            </li>
          ))}
        </ol>
      </div>
      <p className="mt-2.5 flex items-center gap-2 text-[0.82rem] text-muted-foreground"><Trophy className="size-4 text-primary" /> Total {MAX_TOTAL} marks, scored by at least two judges.</p>
    </div>
  ) },
  { id: "disqualification", label: "Disqualification", tone: "dark", body: (
    <ul className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
      {DISQUALIFICATION.map((d, i) => (
        <li key={i} className="grid grid-cols-[1.1rem_minmax(0,1fr)] gap-2 text-[0.72rem] leading-[1.3]">
          <ShieldAlert className="mt-0.5 size-3.5 text-(--rule)" />
          <span className="opacity-90">{d}</span>
        </li>
      ))}
    </ul>
  ) },
  { id: "closing", label: "Ready", body: (
    <div className="space-y-6">
      <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">You know the rules. Grab your teammate and lock in your spot.</p>
      <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-medium text-primary-foreground transition hover:bg-primary/90">
        Register now <ArrowRight className="size-4" />
      </Link>
    </div>
  ) },
];

const titles: Record<string, ReactNode> = {
  cover: <>Play fair. <em className="text-primary">Build honestly.</em></>,
  evaluation: "How you are scored.",
  disqualification: "Disqualification rules",
  closing: <>Ready to <em className="text-primary">build?</em></>,
};

export function Rulebook() {
  const [emblaRef, embla] = useEmblaCarousel({ align: "center", loop: false });
  const [selected, setSelected] = useState(0);

  const activateCard = (index: number) => {
    if (index !== selected) embla?.scrollTo(index);
    else embla?.scrollNext();
  };

  // Trackpad / horizontal-wheel swipe moves the cards; vertical scroll is left to the page.
  const wheelLock = useRef(0);
  const onWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (!embla || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    const now = Date.now();
    if (now - wheelLock.current < 400) return;
    if (event.deltaX > 10) { wheelLock.current = now; embla.scrollNext(); }
    else if (event.deltaX < -10) { wheelLock.current = now; embla.scrollPrev(); }
  };

  const onSelect = useCallback(() => embla && setSelected(embla.selectedScrollSnap()), [embla]);
  useEffect(() => {
    if (!embla) return;
    onSelect();
    embla.on("select", onSelect);
    const hash = window.location.hash.slice(1);
    const idx = slides.findIndex((s) => s.id === hash);
    if (idx > 0) embla.scrollTo(idx, true);
    return () => { embla.off("select", onSelect); };
  }, [embla, onSelect]);

  return (
    <section className="mx-auto max-w-6xl px-4 pt-2 pb-4 sm:px-8 sm:pt-3 sm:pb-5">
      <div className="grid gap-2 sm:flex sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow text-primary">The Rulebook</p>
          <h1 className="mt-1 font-display text-xl sm:text-3xl">Rules, card by card.</h1>
        </div>
      </div>

      <nav aria-label="Jump to rule" className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {slides.map((s, i) => {
          const t = getTheme(s.id);
          const Icon = t.icon;
          const on = i === selected;
          return (
            <button key={s.id} type="button" onClick={() => embla?.scrollTo(i)} aria-pressed={on}
              style={{ "--rule": t.color } as CSSProperties}
              className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.72rem] font-medium transition",
                on ? "border-(--rule) bg-(--rule) text-primary-foreground shadow-[0_6px_18px_-6px_var(--rule)]" : "border-border bg-card text-muted-foreground hover:border-(--rule) hover:text-(--rule)")}>
              <Icon className="size-3.5" /> {t.short}
            </button>
          );
        })}
      </nav>

      <div aria-hidden className="mt-2 h-1 overflow-hidden rounded-full bg-border">
        <div className="h-full rounded-full bg-(--rule) transition-all duration-500"
          style={{ width: `${((selected + 1) / slides.length) * 100}%`, "--rule": getTheme(slides[selected]?.id).color } as CSSProperties} />
      </div>

      <div
        className="mt-2 overflow-hidden py-1"
        ref={emblaRef}
        tabIndex={0}
        aria-roledescription="carousel"
        onKeyDown={(e) => { if (e.key === "ArrowRight") embla?.scrollNext(); if (e.key === "ArrowLeft") embla?.scrollPrev(); }}
        onWheel={onWheel}
      >
        <div className="flex touch-pan-y">
          {slides.map((s, i) => {
            const ch = RULE_CHAPTERS.find((c) => c.id === s.id);
            return (
              <div key={s.id} id={s.id} aria-roledescription="slide" aria-label={s.label}
                onClick={(event) => {
                  if (event.defaultPrevented || window.getSelection()?.toString()) return;
                  if (event.target instanceof Element && event.target.closest("a, button, input, select, textarea")) return;
                  activateCard(i);
                }}
                className={cn("relative min-w-0 shrink-0 grow-0 basis-[90%] cursor-pointer px-2 transition duration-500 focus-within:outline focus-within:outline-2 focus-within:outline-ring motion-reduce:transition-none sm:basis-[86%] lg:basis-[68%]", i === selected ? "z-10 scale-100 opacity-100" : cn("scale-[0.88] opacity-45 blur-[1px]", i < selected ? "rotate-[-2deg]" : "rotate-[2deg]"))}>
                <Button type="button" className="sr-only" disabled={i === selected && i === slides.length - 1}
                  aria-label={i === selected ? "Advance to next rule from this card" : `Open ${s.label} card`}
                  onClick={() => activateCard(i)} />
                <CardShell
                  eyebrow={ch ? `Rule ${ch.num}` : s.label}
                  title={ch ? ch.title : titles[s.id]}
                  index={i} total={slides.length} dark={s.tone === "dark"}
                  theme={getTheme(s.id)} active={i === selected}
                >
                  {s.body}
                </CardShell>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-center gap-4">
        <button type="button" aria-label="Previous rule" onClick={() => embla?.scrollPrev()} disabled={selected === 0}
          className="invisible grid size-10 place-items-center">
          <ChevronLeft className="size-5" />
        </button>
        <div className="flex items-center gap-2">
          {slides.map((s, i) => (
            <button key={s.id} type="button" aria-label={`Go to ${s.label}`} aria-current={i === selected}
              onClick={() => embla?.scrollTo(i)}
              className={cn("h-2.5 rounded-full transition-all duration-300", i === selected ? "w-8 bg-primary" : "w-2.5 bg-border hover:bg-primary/50")} />
          ))}
        </div>
        <button type="button" aria-label="Next rule" onClick={() => embla?.scrollNext()} disabled={selected === slides.length - 1}
          className="invisible grid size-10 place-items-center">
          <ChevronRight className="size-5" />
        </button>
      </div>
    </section>
  );
}
