import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { formatPrice } from "@/lib/data";
import { useSaved } from "@/lib/saved";
import { cn } from "@/lib/utils";
import { AUTH_RETURN_KEY, loginAccount, registerAccount } from "@/lib/auth";
import { useBookings } from "@/lib/bookings";
import { usePublicEventListings } from "@/lib/event-listings";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Log in — SAC COMMUNITY" },
      { name: "description", content: "Log in to see your tickets, bookings and saved events." },
      { property: "og:title", content: "Log in — SAC COMMUNITY" },
      { property: "og:description", content: "Your tickets, bookings and saved events." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

type Tab = "All" | "Purchased" | "Saved";

function Tickets() {
  const [tab, setTab] = useState<Tab>("All");
  const saved = useSaved();
  const bookings = useBookings();
  const submittedEvents = usePublicEventListings();
  const allEvents = submittedEvents;
  const bookingEntries = bookings.flatMap((booking) => {
    const event = allEvents.find((item) => item.slug === booking.eventSlug);
    return event ? [{
      key: booking.id,
      event,
      caption: `Booking ${booking.status} · ${booking.ticketType === "vip" ? "VIP" : "General"} · ${formatPrice(booking.totalPrice)} · ${booking.code}`,
    }] : [];
  });
  const savedEntries = allEvents
    .filter((event) => saved.includes(event.slug))
    .map((event) => ({ key: event.slug, event, caption: "Saved event" }));
  const list = tab === "Purchased"
    ? bookingEntries
    : tab === "Saved"
      ? savedEntries
      : [...bookingEntries, ...savedEntries.filter((savedEvent) => !bookingEntries.some((booking) => booking.event.slug === savedEvent.event.slug))];
  return (
    <section id="tickets" className="mt-6 w-full max-w-md bg-background p-6 text-foreground">
      <h2 className="font-display text-3xl">Tickets</h2>
      <div role="tablist" className="mt-4 flex gap-1 border-b">
        {(["All", "Purchased", "Saved"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={cn("relative px-3 py-2.5 text-[12px] font-bold uppercase tracking-[0.16em]", tab === t ? "text-foreground" : "text-muted-foreground")}>
            {t}
            <span className={cn("absolute inset-x-2 -bottom-px h-0.5 bg-primary transition-transform", tab === t ? "scale-x-100" : "scale-x-0")} />
          </button>
        ))}
      </div>
      <ul className="mt-4 space-y-3">
        {list.map(({ key, event, caption }) => (
          <li key={key}>
            <Link to="/event/$slug" params={{ slug: event.slug }} className="flex items-center gap-3">
              <span className="relative aspect-[4/5] h-12 shrink-0 overflow-hidden">
                {event.img && <img src={event.img} alt="" className="absolute inset-0 h-full w-full object-cover" />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{event.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{event.date} · {event.city}</span>
                <span className="block truncate text-[11px] text-muted-foreground">{caption}</span>
              </span>
            </Link>
          </li>
        ))}
        {list.length === 0 && (
          <li className="text-sm text-muted-foreground">
            {tab === "Purchased" ? "No bookings yet." : "Nothing saved yet."}
          </li>
        )}
      </ul>
    </section>
  );
}

function ProfilePage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "register") {
        if (!name.trim()) throw new Error("Please enter your name.");
        await registerAccount({ name: name.trim(), email: email.trim(), password });
      } else {
        await loginAccount(email, password);
      }
      const returnTo = localStorage.getItem(AUTH_RETURN_KEY);
      localStorage.removeItem(AUTH_RETURN_KEY);
      if (returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")) window.location.assign(returnTo);
      else void router.navigate({ to: "/" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to continue.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[100svh] flex-col items-center justify-center bg-ink px-5 pb-10 pt-24 text-ink-foreground">
      <form onSubmit={submit} className="w-full max-w-md bg-background p-8 text-foreground">
        <h1 className="font-display text-5xl">{mode === "login" ? "Welcome back" : "Create account"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{mode === "login" ? "Log in to continue." : "Register to list and manage events."}</p>
        {mode === "register" && (
          <input required name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="mt-8 w-full border-b-2 border-foreground bg-transparent py-3 outline-none" />
        )}
        <input required name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className={cn("w-full border-b-2 border-foreground bg-transparent py-3 outline-none", mode === "login" ? "mt-8" : "mt-4")} />
        <input
          required
          name="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={mode === "register" ? "Password (at least 10 characters)" : "Password"}
          autoComplete={mode === "register" ? "new-password" : "current-password"}
          minLength={mode === "register" ? 10 : undefined}
          className="mt-4 w-full border-b-2 border-foreground bg-transparent py-3 outline-none"
        />
        {error && <p role="alert" className="mt-4 text-sm text-primary">{error}</p>}
        <button type="submit" disabled={busy} className="mt-8 w-full bg-primary py-4 text-[12px] font-bold uppercase tracking-[0.16em] text-primary-foreground disabled:opacity-60">
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Register"}
        </button>
        <button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }} className="mt-4 w-full text-center text-xs font-semibold text-muted-foreground">
          {mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}
        </button>
      </form>
      <Tickets />
    </div>
  );
}
