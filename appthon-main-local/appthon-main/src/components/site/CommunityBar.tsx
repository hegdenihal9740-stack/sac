import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useState } from "react";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Wordmark } from "./Wordmark";

const APPTHON_NAV = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/rules", label: "Rules" },
  { to: "/prizes", label: "Prizes" },
  { to: "/schedule", label: "Schedule" },
  { to: "/faq", label: "FAQ" },
  { to: "/contact", label: "Contact" },
  { to: "/submit", label: "Submit" },
] as const;

export function CommunityBar({
  solid,
}: {
  solid: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header
        className={`sticky inset-x-0 top-0 z-50 transition-[background-color,height,box-shadow,color] duration-300 ease-out ${
          solid
            ? "h-14 [--site-header-height:3.5rem] bg-background/95 text-foreground shadow-[0_1px_0_var(--color-border)] backdrop-blur-md"
            : "h-20 [--site-header-height:5rem] bg-transparent text-ink-foreground"
        }`}
      >
        <div className="mx-auto flex h-full max-w-[1480px] items-center gap-2 px-4 max-[359px]:gap-1 max-[359px]:px-3 sm:gap-6 md:px-8">
          <a
            href="/"
            className="sac-community-wordmark whitespace-nowrap text-sm tracking-wide min-[360px]:text-base sm:text-xl md:text-2xl"
          >
            SAC <span className="sac-community-wordmark-accent">COMMUNITY</span>
          </a>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/register" className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-2.5 text-sm font-semibold text-primary-foreground transition hover:glow hover:-translate-y-0.5 sm:px-5">
              Register<span className="hidden sm:inline"> Now</span>
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex size-10 items-center justify-center rounded-full border border-border"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
            </button>
          </div>
        </div>
      </header>
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right" className="w-[88vw] max-w-[22rem] bg-lavender p-0 [&>button]:hidden">
          <div className="flex h-16 items-center justify-between border-b border-lavender-deep px-6">
            <SheetTitle><Wordmark variant="compact" /></SheetTitle>
            <SheetDescription className="sr-only">Site navigation</SheetDescription>
            <SheetClose className="inline-flex size-10 items-center justify-center rounded-full border border-lavender-deep" aria-label="Close menu">
              <X className="size-5" aria-hidden />
            </SheetClose>
          </div>
          <nav aria-label="Appthon" className="px-5 py-5">
            <p className="eyebrow mb-3 px-3 text-muted-foreground">Explore Appthon</p>
            <ul className="space-y-1">
              {APPTHON_NAV.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    activeOptions={{ exact: item.to === "/" }}
                    className="flex items-center rounded-lg border border-transparent px-3 py-2 font-display text-2xl transition-colors hover:border-lavender-deep hover:bg-white/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
                    activeProps={{ className: "!border-lavender-deep !bg-white !text-primary shadow-sm" }}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href="/" onClick={() => setMenuOpen(false)} className="flex items-center rounded-lg border border-transparent px-3 py-2 font-display text-2xl transition-colors hover:border-lavender-deep hover:bg-white/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary">
                  SAC Community
                </a>
              </li>
            </ul>
            <Link to="/register" onClick={() => setMenuOpen(false)} className="mt-6 flex h-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
              Register your team
            </Link>
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
