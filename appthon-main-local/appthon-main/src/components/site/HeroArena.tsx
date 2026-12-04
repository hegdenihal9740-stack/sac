import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowDown, Code2, Sparkles, Trophy } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Countdown } from "./Arena";
import { Wordmark } from "./Wordmark";

const WORDS = ["idea.", "code.", "app.", "impact.", "win."];
const CODE = [
  ["k", "const "], ["v", "team"], ["p", " = "], ["s", "\"you + partner\""], ["p", ";"], ["n", ""],
  ["k", "function "], ["f", "build"], ["p", "(idea) {"], ["n", ""],
  ["p", "  "], ["k", "return "], ["f", "ship"], ["p", "(idea, "], ["s", "\"impact\""], ["p", ");"], ["n", ""],
  ["p", "}"], ["n", ""],
  ["f", "build"], ["p", "("], ["s", "\"your big idea\""], ["p", ") "], ["c", "// 🏆"],
] as const;
const COLOR: Record<string, string> = { k: "text-accent", v: "text-cyan", p: "text-muted-foreground", s: "text-primary", f: "text-cyan", c: "text-muted-foreground", n: "" };

function useRotatingWord() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % WORDS.length), 2000);
    return () => clearInterval(id);
  }, []);
  return i;
}

function useTyped(total: number) {
  const [n, setN] = useState(total);
  useEffect(() => {
    setN(0);
    let x = 0;
    const id = setInterval(() => {
      x = x >= total + 30 ? 0 : x + 1;
      setN(x);
    }, 90);
    return () => clearInterval(id);
  }, [total]);
  return n;
}

function Editor() {
  const shown = useTyped(CODE.length);
  const done = shown >= CODE.length;
  const lines: (typeof CODE)[number][][] = [[]];
  CODE.slice(0, shown).forEach((t) => (t[0] === "n" ? lines.push([]) : lines[lines.length - 1]!.push(t)));
  return (
    <div className="glass neon-border overflow-hidden rounded-2xl shadow-[var(--shadow-soft)]">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <span className="size-3 rounded-full bg-destructive" /><span className="size-3 rounded-full bg-warning" /><span className="size-3 rounded-full bg-success" />
        <span className="ml-3 font-mono text-xs text-muted-foreground">appthon.tsx</span>
        <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${done ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>{done ? "✓ DEPLOYED" : "BUILDING…"}</span>
      </div>
      <pre className="min-h-52 p-5 text-left text-sm leading-7 sm:text-[15px]">
        {lines.map((l, i) => (
          <div key={i} className="flex">
            <span className="mr-4 w-4 select-none text-right text-muted-foreground/50">{i + 1}</span>
            <span>{l.map((t, j) => <span key={j} className={COLOR[t[0]]}>{t[1]}</span>)}{i === lines.length - 1 && <span className="caret ml-0.5 inline-block h-5 w-2 translate-y-1 bg-primary" />}</span>
          </div>
        ))}
      </pre>
      <div className="h-1 bg-secondary"><div className="h-full bg-neon transition-all duration-100" style={{ width: `${Math.min(100, (shown / CODE.length) * 100)}%` }} /></div>
    </div>
  );
}

export function HeroArena({ regClose, meta }: { regClose?: string | undefined; meta: readonly (readonly [string, string, string?])[] }) {
  const wi = useRotatingWord();
  const ref = useRef<HTMLElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const onMove = (e: MouseEvent<HTMLElement>) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    if (tiltRef.current) {
      tiltRef.current.style.transform = `perspective(1100px) rotateY(${(x - 0.5) * 14}deg) rotateX(${(0.5 - y) * 10}deg)`;
    }
    if (glowRef.current) {
      glowRef.current.style.background = `radial-gradient(600px circle at ${x * 100}% ${y * 100}%, color-mix(in oklab, var(--primary) 16%, transparent), transparent 60%)`;
    }
  };
  const onLeave = () => {
    if (tiltRef.current) tiltRef.current.style.transform = "perspective(1100px) rotateY(0deg) rotateX(0deg)";
    if (glowRef.current) {
      glowRef.current.style.background = "radial-gradient(600px circle at 50% 50%, color-mix(in oklab, var(--primary) 16%, transparent), transparent 60%)";
    }
  };

  return (
    <section aria-label="Appthon hero" ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} className="relative overflow-hidden">
      <div ref={glowRef} aria-hidden className="pointer-events-none absolute inset-0 transition-[background] duration-300" style={{ background: "radial-gradient(600px circle at 50% 50%, color-mix(in oklab, var(--primary) 16%, transparent), transparent 60%)" }} />
      <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:pt-20">
        <div>
          <Wordmark variant="compact" className="mb-6 h-10 w-auto sm:mb-8 sm:h-16" />
          <p className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-sm">
            <Sparkles className="size-4 text-primary" aria-hidden /> Student app-building championship · 2026
          </p>
          <h1 className="mt-6 font-display display-xl">
            <span className="word-in block">Your</span>
            <span className="relative block h-[1em] overflow-hidden">
              {WORDS.map((w, i) => (
                <span key={w} className="text-neon absolute left-0 top-0 transition-all duration-700" style={{ transform: `translateY(${i === wi ? 0 : i === (wi + WORDS.length - 1) % WORDS.length ? -110 : 110}%)`, opacity: i === wi ? 1 : 0 }}>{w}</span>
              ))}
            </span>
            <span className="word-in -mt-[0.15em] block text-[0.55em] text-muted-foreground" style={{ animationDelay: ".2s" }}>starts here.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">
            One month. Two teammates. One real social problem. Build an app that matters — then pitch it live for the top prize.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/register" className="shine group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full bg-primary px-8 py-3.5 font-semibold text-primary-foreground transition hover:-translate-y-0.5 hover:glow">
              Join the battle <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden />
            </Link>
            <a href={`${import.meta.env.BASE_URL}#social-impact`} className="inline-flex items-center justify-center gap-2 rounded-full glass px-8 py-3.5 font-medium transition hover:border-primary">
              Explore <ArrowDown className="size-4" aria-hidden />
            </a>
          </div>
          <div className="mt-10"><Countdown target={regClose} label="Registration closes in" /></div>
        </div>

        <div className="relative" style={{ perspective: "1100px" }}>
          <div ref={tiltRef} className="transition-transform duration-200 ease-out [transform-style:preserve-3d]" style={{ transform: "perspective(1100px) rotateY(0deg) rotateX(0deg)" }}>
            <Editor />
          </div>
          {[
            { icon: Code2, t: "Code", c: "left-0 top-[-8%] sm:left-[-6%]", d: "0s" },
            { icon: Sparkles, t: "Design", c: "right-[4%] top-[-12%]", d: "-2s" },
            { icon: Trophy, t: "Win", c: "left-[-4%] bottom-[-6%]", d: "-4s" },
          ].map((b) => (
            <span key={b.t} className={`float-y glass absolute flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${b.c}`} style={{ animationDelay: b.d }}>
              <b.icon className="size-4 text-primary" aria-hidden /> {b.t}
            </span>
          ))}
        </div>
      </div>
      <dl className="relative mx-auto grid max-w-7xl grid-cols-1 gap-3 px-5 pb-14 sm:grid-cols-3 sm:px-8">
        {meta.map(([k, v, href]) => (
          <div key={k} className="tilt glass rounded-xl px-5 py-4">
            <dt className="eyebrow text-primary">{k}</dt>
            <dd className="mt-1 font-medium">{href ? <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-primary">{v}</a> : v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Count-up number when scrolled into view. */
export function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(to);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setV(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - start) / 1400);
        setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return <span ref={ref}>{v}{suffix}</span>;
}
