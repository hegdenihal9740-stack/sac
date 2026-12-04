export function DeskProps() {
  return (
    <>
      {/* Lavender sticky note — upper left */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-4 top-10 hidden w-32 -rotate-6 rounded-[2px] bg-lavender-deep px-4 py-4 shadow-[0_14px_24px_-14px_oklch(0.25_0.06_290/0.45)] ring-1 ring-primary/10 md:block lg:left-10 lg:top-14 lg:w-36"
      >
        <p className="font-hand text-2xl leading-[1.15] text-ink-foreground/90">
          Build
          <br />
          Innovate
          <br />
          <span className="underline decoration-primary/50 decoration-2 underline-offset-4">Create</span>
        </p>
      </div>

      {/* Participant ID badge — upper right */}
      <div
        aria-hidden
        className="pointer-events-none absolute right-6 top-6 hidden rotate-12 md:block lg:right-14 lg:top-10"
      >
        <div className="mx-auto -mb-2 h-10 w-5 rounded-t-sm bg-primary/85 shadow-sm" />
        <div className="relative flex h-36 w-28 flex-col items-center justify-between overflow-hidden rounded-lg bg-lavender p-3 shadow-[0_18px_32px_-16px_oklch(0.22_0.06_290/0.45)] ring-1 ring-primary/15">
          <div className="h-1.5 w-8 rounded-full bg-desk-grain" />
          <div className="flex flex-col items-center gap-1">
            <span className="font-mono text-2xl font-semibold tracking-tighter text-ink-foreground">&lt;/&gt;</span>
            <span className="font-mono text-[10px] font-medium tracking-[0.2em] text-ink-foreground/80">APPTHON</span>
          </div>
          <div className="-mx-3 -mb-3 h-5 w-[calc(100%+1.5rem)] bg-primary/80" />
        </div>
      </div>

      {/* Subtle cutting mat edge — far left */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-80 hidden h-96 w-40 -rotate-3 rounded-r-md bg-primary/20 shadow-md ring-1 ring-primary/25 xl:block"
        style={{
          backgroundImage:
            "linear-gradient(to right, oklch(0.99 0 0 / 0.35) 1px, transparent 1px), linear-gradient(to bottom, oklch(0.99 0 0 / 0.35) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />

      {/* Subtle coffee cup rim — far right */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-14 top-64 hidden size-28 rounded-full border-8 border-paper bg-ink/85 shadow-[0_14px_28px_-10px_oklch(0.2_0.04_60/0.4)] xl:block"
      />
    </>
  );
}

export function TornLavenderEdge() {
  return (
    <div aria-hidden className="pointer-events-none relative -mt-3 h-5 w-full overflow-hidden">
      <svg viewBox="0 0 1200 28" preserveAspectRatio="none" className="h-full w-full fill-purple-soft/55">
        <path d="M0 16 L35 9 L78 18 L124 7 L172 19 L225 10 L280 21 L336 8 L392 17 L454 6 L512 19 L574 9 L632 20 L694 7 L752 16 L814 9 L874 20 L936 8 L996 18 L1058 9 L1120 19 L1172 10 L1200 15 L1200 28 L0 28 Z" />
      </svg>
    </div>
  );
}

export function AppthonStamp() {
  return (
    <div
      aria-hidden
      className="pointer-events-none inline-flex size-24 -rotate-12 select-none items-center justify-center rounded-full border-2 border-dashed border-primary/55 bg-lavender/40 text-primary shadow-xs sm:size-28"
    >
      <div className="flex size-[84%] flex-col items-center justify-center rounded-full border border-primary/45 text-center">
        <span className="font-mono text-[8px] tracking-[0.22em] text-primary/80">APPTHON</span>
        <span className="my-0.5 font-mono text-xl font-semibold leading-none tracking-tighter text-primary">&lt;/&gt;</span>
        <span className="font-mono text-[7px] tracking-[0.18em] text-primary/75">OFFICIAL</span>
      </div>
    </div>
  );
}

export function CurvedArrow({ direction = "left" }: { direction?: "left" | "up-right" }) {
  if (direction === "up-right") {
    return (
      <svg aria-hidden viewBox="0 0 48 28" className="h-6 w-10 stroke-primary/75" fill="none" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 24 C18 22, 32 16, 42 5" />
        <path d="M34 5 L42 5 L41 13" />
      </svg>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 44 20" className="h-5 w-10 stroke-primary/75" fill="none" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M41 11 C28 14, 16 12, 4 10" />
      <path d="M11 5 L4 10 L11 15" />
    </svg>
  );
}