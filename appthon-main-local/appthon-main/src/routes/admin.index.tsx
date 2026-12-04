import { createFileRoute, Link } from "@tanstack/react-router";
import { useAdmin } from "@/components/admin/AdminContext";
import { LoadState, PageTitle, Panel, StatusBadge, fmtDay } from "@/components/admin/ui";
import { overviewStats } from "@/lib/admin-logic";

export const Route = createFileRoute("/admin/")({ component: Overview });

function Overview() {
  const { data } = useAdmin();
  if (!data) return <><PageTitle num="01" title="Overview" /><LoadState /></>;
  const s = overviewStats(data);
  const cards = [
    { label: "Total registrations", v: s.total, to: "all" }, { label: "Pending", v: s.pending, to: "pending" }, { label: "Approved", v: s.approved, to: "approved" },
    { label: "Rejected", v: s.rejected, to: "rejected" },
  ] as const;
  return (
    <>
      <PageTitle num="01" title="Overview" intro="Counts below come from the live registration and submission records." />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} to="/admin/registrations" search={{ status: c.to }} className="rounded-lg border border-border bg-card p-4 transition-shadow hover:shadow-[var(--shadow-soft)]">
            <p className="eyebrow text-[0.62rem] text-muted-foreground">{c.label}</p>
            <p className="mt-2 font-display text-4xl">{c.v}</p>
          </Link>
        ))}
      </div>
      <EventReadiness />
      <Countdowns settings={data.settings} />
      <div className="mt-8">
        <Panel title="Recent registrations" tab="Index">
          {data.registrations.length === 0 ? <p className="text-sm text-muted-foreground">No registrations yet.</p> : (
            <ul className="divide-y divide-border">
              {data.registrations.slice(0, 6).map((r) => (
                <li key={r.id}><Link to="/admin/registrations" search={{ id: r.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5 hover:text-primary">
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{r.project.title}</span><span className="eyebrow text-[0.62rem] text-muted-foreground">{r.code} · {r.leader.name} · {fmtDay(r.createdAt)}</span></span>
                  <StatusBadge status={r.status} />
                </Link></li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

function EventReadiness() {
  return (
    <Panel title="Before the event" tab="Readiness" className="mt-6">
      <div className="rounded-md border border-border bg-lavender/30 p-3">
        <p className="text-sm font-medium">Offline backups</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">Download the full registration PDF or Excel report and event schedule before the event; store both files securely.</p>
        <div className="mt-2 flex flex-wrap gap-3 text-xs font-medium">
          <Link to="/admin/registrations" className="text-primary underline underline-offset-2">Registration PDF and Excel exports</Link>
          <Link to="/admin/content" className="text-primary underline underline-offset-2">Schedule export</Link>
        </div>
      </div>
    </Panel>
  );
}

const DEADLINES = [["regClose", "Registration closes"], ["submissionDeadline", "Submissions close"], ["finalDate", "Final presentation"]] as const;
function Countdowns({ settings }: { settings: Record<string, string> }) {
  const now = Date.now();
  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-3">
      {DEADLINES.map(([k, label]) => {
        const t = Date.parse(settings[k] ?? "");
        const days = Number.isNaN(t) ? null : Math.ceil((t - now) / 86_400_000);
        return (
          <Link key={k} to="/admin/content" className="rounded-lg border border-border bg-lavender/40 p-4 hover:shadow-[var(--shadow-soft)]">
            <p className="eyebrow text-[0.62rem] text-muted-foreground">{label}</p>
            <p className="mt-1 font-display text-2xl">{days == null ? "Date not set" : days > 0 ? `${days} day${days === 1 ? "" : "s"} left` : days === 0 ? "Today" : "Closed"}</p>
            {days != null && <p className="text-xs text-muted-foreground">{fmtDay(settings[k])}</p>}
          </Link>
        );
      })}
    </div>
  );
}
