import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { CommunityBar } from "./CommunityBar";
import { Footer } from "./Footer";
import { ArenaBackground } from "./Arena";

export function SiteLayout({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 40);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  const isHome = pathname === "/" || pathname === "/appthon" || pathname === "/appthon/";
  const solidHeader = scrolled || !isHome;

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip">
      <ArenaBackground />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <CommunityBar solid={solidHeader} />
      <main id="main" className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export function PageHero({ eyebrow, title, intro, children }: { eyebrow: string; title: ReactNode; intro?: ReactNode; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div className="mx-auto max-w-7xl px-5 pb-10 pt-10 sm:px-8 sm:pb-20 sm:pt-20">
        <p className="eyebrow text-primary">{eyebrow}</p>
        <h1 className="mt-4 max-w-4xl font-display display-lg [&_em]:text-neon">{title}</h1>
        {intro && <p className="mt-5 max-w-2xl text-lg text-muted-foreground">{intro}</p>}
        {children}
      </div>
    </section>
  );
}

export function SectionHead({ eyebrow, title, intro, invert = false }: { eyebrow: string; title: ReactNode; intro?: ReactNode; invert?: boolean }) {
  return (
    <div className="max-w-3xl">
      <p className={invert ? "eyebrow text-purple-soft" : "eyebrow text-primary"}>{eyebrow}</p>
      <h2 className="mt-3 font-display display-md [&_em]:text-neon">{title}</h2>
      {intro && <p className={invert ? "mt-4 text-lg text-ink-foreground/75" : "mt-4 text-lg text-muted-foreground"}>{intro}</p>}
    </div>
  );
}
