import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  LayoutDashboard,
  Users,
  FolderOpen,
  CalendarDays,
  Mail,
  LogOut,
  ScrollText,
  Eye,
  EyeOff,
} from "lucide-react";
import { adminWhoAmI } from "@/lib/admin-panel.functions";
import { AdminProvider, useAdmin } from "@/components/admin/AdminContext";
import { btnGhost, btnPrimary, inputSm } from "@/components/admin/ui";
import { Wordmark } from "@/components/site/Wordmark";
import { getPhpUser, phpAuthRequest } from "@/lib/php-auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({ meta: [{ title: "Admin Panel — Appthon" }, { name: "robots", content: "noindex" }] }),
  component: AdminRoot,
});

function useSessionEmail() {
  const [state, setState] = useState<{ ready: boolean; email: string | null; userId: string | null }>({ ready: false, email: null, userId: null });
  useEffect(() => {
    let active = true;
    const refresh = () => {
      void getPhpUser().then((user) => {
        if (active) setState({ ready: true, email: user?.email ?? null, userId: user?.id ?? null });
      }).catch(() => {
        if (active) setState({ ready: true, email: null, userId: null });
      });
    };
    refresh();
    window.addEventListener("php-auth-changed", refresh);
    return () => {
      active = false;
      window.removeEventListener("php-auth-changed", refresh);
    };
  }, []);
  return state;
}

function AdminRoot() {
  const session = useSessionEmail();
  const [loginConfirmed, setLoginConfirmed] = useState(false);
  const who = useServerFn(adminWhoAmI);
  const role = useQuery({ queryKey: ["admin", "whoami", session.userId], queryFn: () => who(), enabled: loginConfirmed && !!session.userId, retry: false });

  if (!session.ready || (loginConfirmed && session.userId && role.isPending)) return <Shell0><p className="text-sm text-muted-foreground">Checking access…</p></Shell0>;
  if (!loginConfirmed) return <Gate signedInAs={null} onSignedIn={() => setLoginConfirmed(true)} />;
  const isAdmin = !!session.userId && !!role.data?.isAdmin;
  if (!isAdmin) return <Gate signedInAs={session.userId ? session.email : null} onSignedIn={() => setLoginConfirmed(true)} />;
  return (
    <AdminProvider email={session.email}>
      <AdminShell />
    </AdminProvider>
  );
}

function Shell0({ children }: { children: React.ReactNode }) {
  return <div className="desk-surface grid min-h-screen place-items-center p-5"><div className="paper-grain w-full max-w-md rounded-lg border border-paper-edge p-8 shadow-[var(--shadow-page)]">{children}</div></div>;
}

function Gate({ signedInAs, onSignedIn }: { signedInAs: string | null; onSignedIn: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      await phpAuthRequest("/login", { email: email.trim(), password });
      setBusy(false);
      onSignedIn();
    } catch (error) {
      setBusy(false);
      setErr(error instanceof Error ? error.message : "That email and password didn't match an account.");
    }
  };
  return (
    <Shell0>
      <Wordmark />
      <p className="eyebrow mt-6 text-primary">Organiser's desk</p>
      <h1 className="mt-1 font-display text-4xl">Admin Portal</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">Sign in with an authorised account to manage registrations, submissions and event details.</p>
      {signedInAs ? (
        <div className="mt-5 space-y-4 text-sm">
          <p>You're signed in as <strong>{signedInAs}</strong>, but this account doesn't have administrator access.</p>
          <p className="text-muted-foreground">Admin access requires an authorised account with the admin role.</p>
          <button className={btnGhost} onClick={() => void phpAuthRequest("/logout").catch((error) => setErr(error instanceof Error ? error.message : "Could not sign out."))}>Sign out</button>
          {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
        </div>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-3">
          <div><label htmlFor="ad-email" className="mb-1 block text-sm font-medium">Email</label><input id="ad-email" type="email" required autoComplete="username" className={inputSm} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div>
            <label htmlFor="ad-pass" className="mb-1 block text-sm font-medium">
              Password
            </label>
            <div className="relative">
              <input
                id="ad-pass"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                className={cn(inputSm, "pr-10")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <Eye aria-hidden="true" className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
          {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
          <button type="submit" disabled={busy} className={cn(btnPrimary, "w-full py-2")}>{busy ? "Signing in…" : "Sign in to Admin"}</button>
          <p className="text-xs leading-5 text-muted-foreground">Administrator accounts are provisioned by the site owner; there is no public administrator sign-up.</p>
        </form>
      )}
    </Shell0>
  );
}

const NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/admin/registrations", label: "Registrations", icon: Users },
  { to: "/admin/projects", label: "Projects", icon: FolderOpen },
  { to: "/admin/content", label: "Content & Dates", icon: CalendarDays },
  { to: "/admin/emails", label: "Emails", icon: Mail },
  { to: "/admin/audit", label: "Audit log", icon: ScrollText },
] as const;

function AdminShell() {
  const { email } = useAdmin();
  const navigate = useNavigate();
  const navRef = useRef<HTMLElement>(null);
  const [navEdges, setNavEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const updateEdges = () => {
      const maxScroll = nav.scrollWidth - nav.clientWidth;
      const next = { left: nav.scrollLeft > 1, right: nav.scrollLeft < maxScroll - 1 };
      setNavEdges((current) =>
        current.left === next.left && current.right === next.right ? current : next,
      );
    };
    updateEdges();
    nav.addEventListener("scroll", updateEdges, { passive: true });
    const resizeObserver = new ResizeObserver(updateEdges);
    resizeObserver.observe(nav);
    if (nav.firstElementChild instanceof HTMLElement) resizeObserver.observe(nav.firstElementChild);
    return () => {
      nav.removeEventListener("scroll", updateEdges);
      resizeObserver.disconnect();
    };
  }, []);
  const signOut = async () => {
    await phpAuthRequest("/logout");
    navigate({ to: "/admin" });
  };
  return (
    <div className="min-h-screen bg-lavender/60">
      <div className="mx-auto grid max-w-[1400px] grid-cols-[minmax(0,1fr)] lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-border bg-card lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between gap-3 px-5 py-4 lg:block">
            <Link to="/" aria-label="Appthon home" className="rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"><Wordmark variant="compact" /></Link>
            <p className="eyebrow text-[0.62rem] text-muted-foreground lg:mt-2">Organiser's control desk</p>
          </div>
          <div className="relative min-w-0">
            {navEdges.left && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-card to-transparent lg:hidden" />}
            <nav ref={navRef} aria-label="Admin" className="no-scrollbar overflow-x-auto px-3 pb-3 lg:overflow-visible">
              <ul className="flex w-max min-w-full gap-1 whitespace-nowrap lg:w-auto lg:flex-col">
                {NAV.map((n) => (
                  <li key={n.to} className="shrink-0">
                    <Link to={n.to} activeOptions={{ exact: "exact" in n }} className="flex items-center gap-2.5 rounded-md border border-transparent px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
                      activeProps={{ className: "!border-border !bg-lavender !text-foreground font-medium shadow-xs" }}>
                      <n.icon className="size-4 shrink-0" aria-hidden />{n.label}
                    </Link>
                  </li>
                ))}
                <li className="shrink-0 lg:mt-2 lg:border-t lg:border-border lg:pt-2">
                  <button onClick={signOut} className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary">
                    <LogOut className="size-4 shrink-0" aria-hidden />Sign out
                  </button>
                </li>
              </ul>
            </nav>
            {navEdges.right && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-card to-transparent lg:hidden" />}
          </div>
          <div className="space-y-3 border-t border-border px-5 py-4">
            <p className="eyebrow text-[0.62rem] text-primary">Live data</p>
            <p className="text-xs leading-5 text-muted-foreground">Changes are saved to the live database.</p>
            {email && <p className="truncate text-xs text-muted-foreground" title={email}>{email}</p>}
          </div>
        </aside>
        <div className="min-w-0">
          <main className="px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
