import { useEffect, useState } from "react";

const SPARKS = Array.from({ length: 12 }, (_, i) => ({
  left: (i * 37) % 100,
  dur: 9 + ((i * 7) % 11),
  delay: -((i * 13) % 17),
  size: 2 + (i % 3),
}));

/** Fixed animated backdrop: drifting neon blobs, moving grid, rising sparks. */
export function ArenaBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      <div className="arena-blob left-[-10%] top-[-10%] size-[45vw] bg-primary/50" />
      <div className="arena-blob right-[-12%] top-[20%] size-[40vw] bg-accent/60" style={{ animationDelay: "-6s" }} />
      <div className="arena-blob bottom-[-15%] left-[25%] size-[42vw] bg-cyan/50" style={{ animationDelay: "-12s" }} />
      <div className="arena-grid" />
      {SPARKS.map((s, i) => (
        <span key={i} className="spark" style={{ left: `${s.left}%`, width: s.size, height: s.size, animationDuration: `${s.dur}s`, animationDelay: `${s.delay}s` }} />
      ))}
    </div>
  );
}

export function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items];
  return (
    <div className="relative overflow-hidden border-y border-border bg-primary py-4 text-primary-foreground">
      <div className="marquee-track gap-10">
        {row.map((t, i) => (
          <span key={i} className="flex items-center gap-10 whitespace-nowrap font-display text-xl uppercase sm:text-2xl">
            {t} <span aria-hidden className="text-accent">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function parse(d?: string) {
  if (!d) return null;
  const t = Date.parse(d);
  return Number.isNaN(t) ? null : t;
}

/** Live countdown; shows placeholders until hydrated or when no date is set. */
export function Countdown({ target, label }: { target?: string | undefined; label: string }) {
  const ts = parse(target);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = ts && now ? Math.max(0, ts - now) : null;
  const parts: [string, string][] = [
    ["Days", diff == null ? "--" : String(Math.floor(diff / 864e5))],
    ["Hrs", diff == null ? "--" : String(Math.floor(diff / 36e5) % 24).padStart(2, "0")],
    ["Min", diff == null ? "--" : String(Math.floor(diff / 6e4) % 60).padStart(2, "0")],
    ["Sec", diff == null ? "--" : String(Math.floor(diff / 1e3) % 60).padStart(2, "0")],
  ];
  return (
    <div>
      <p className="eyebrow text-muted-foreground">{ts ? label : `${label} · date to be announced`}</p>
      <div className="mt-3 flex gap-2 sm:gap-3">
        {parts.map(([k, v]) => (
          <div key={k} className="glass neon-border min-w-16 rounded-xl px-3 py-2.5 text-center sm:min-w-20">
            <div className="font-display text-2xl tabular-nums sm:text-3xl">{v}</div>
            <div className="eyebrow mt-1 text-[0.6rem] text-primary">{k}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
