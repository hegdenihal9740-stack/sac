import { Link } from "@tanstack/react-router";
import { Wordmark } from "./Wordmark";

const COMPETITION = [
  { to: "/register", label: "Register" },
  { to: "/submit", label: "Project Submission" },
  { to: "/rules", label: "Rules & Guidelines" },
  { to: "/prizes", label: "Prizes" },
  { to: "/schedule", label: "Event Schedule" },
] as const;

const EXPLORE = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/faq", label: "FAQ" },
  { to: "/contact", label: "Contact" },
  { to: "/privacy", label: "Privacy & Consent" },
  { to: "/admin", label: "Admin Portal" },
] as const;

const linkCls = "text-ink-foreground/80 hover:text-ink-foreground";

export function Footer() {
  return (
    <footer className="bg-ink text-ink-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Wordmark variant="full" className="h-16 md:h-20" />
          <p className="mt-4 max-w-sm text-sm text-ink-foreground/70">
            From Idea to Impact — an inter-collegiate innovation and application competition. Build something real, present it, and let it speak for you.
          </p>
          <p className="mt-5 text-sm text-ink-foreground/80">
            <span className="font-medium text-purple-soft">Organising institution:</span> To be announced.
          </p>
          <p className="mt-2 max-w-sm text-sm text-ink-foreground/60">
            Dates, venue, prizes and contact details are published here as soon as they are confirmed.
          </p>
          <p className="mt-6 font-hand text-2xl text-purple-soft">Idea → Application → Impact → Recognition</p>
        </div>
        <nav aria-label="Competition">
          <p className="eyebrow text-purple-soft">Competition</p>
          <ul className="mt-4 space-y-2 text-sm">
            {COMPETITION.map((n) => (
              <li key={n.to}><Link to={n.to} className={linkCls}>{n.label}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Explore">
          <p className="eyebrow text-purple-soft">Explore</p>
          <ul className="mt-4 space-y-2 text-sm">
            {EXPLORE.map((n) => (
              <li key={n.to}><Link to={n.to} className={linkCls}>{n.label}</Link></li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-ink-foreground/10">
        <p className="mx-auto max-w-7xl px-5 py-5 eyebrow text-ink-foreground/50 sm:px-8">© 2026 Appthon®. All rights reserved.</p>
      </div>
    </footer>
  );
}
