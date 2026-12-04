import { createFileRoute } from "@tanstack/react-router";
import { useAdmin } from "@/components/admin/AdminContext";
import { PageTitle, Panel, fmtDate, inputSm } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/audit")({
  validateSearch: (s: Record<string, unknown>): { q?: string | undefined; day?: string | undefined } => ({
    ...(typeof s["q"] === "string" ? { q: s["q"] } : {}),
    ...(typeof s["day"] === "string" ? { day: s["day"] } : {}),
  }),
  component: Audit,
});

function Audit() {
  const { audit: all } = useAdmin();
  const { q = "", day = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const term = q.trim().toLowerCase();
  const audit = all?.filter((a) => (!day || a.createdAt.slice(0, 10) === day) && (!term || [a.action, a.actor, a.targetType, a.targetId].some((v) => v?.toLowerCase().includes(term))));
  return (
    <>
      <PageTitle num="A" title="Audit log" intro="Every administrative change, newest first. This history can't be edited." />
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
        <input type="search" name="audit-search" aria-label="Search audit log" placeholder="Search person or action" value={q} className={inputSm} onChange={(e) => navigate({ search: (p) => ({ ...p, q: e.target.value || undefined }), replace: true })} />
        <input type="date" name="audit-date" aria-label="Filter by date" value={day} className={inputSm} onChange={(e) => navigate({ search: (p) => ({ ...p, day: e.target.value || undefined }), replace: true })} />
      </div>
      <Panel>
        {!audit ? <p className="text-sm text-muted-foreground">Loading…</p> : audit.length === 0 ? <p className="text-sm text-muted-foreground">{all?.length ? "No actions match these filters." : "No actions recorded yet."}</p> : (
          <ul className="divide-y divide-border">
            {audit.map((a) => (
              <li key={a.id} className="grid gap-1 py-2.5 text-sm sm:grid-cols-[170px_minmax(0,1fr)]">
                <span className="font-mono text-xs text-muted-foreground">{fmtDate(a.createdAt)}</span>
                <span className="min-w-0"><span className="eyebrow mr-2 text-[0.62rem] text-primary">{a.action}</span>{a.targetType}{a.targetId ? ` · ${a.targetId}` : ""}
                  <span className="block truncate text-xs text-muted-foreground">by {a.actor ?? "unknown"} {a.details && a.details !== "{}" ? `· ${a.details}` : ""}</span></span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
