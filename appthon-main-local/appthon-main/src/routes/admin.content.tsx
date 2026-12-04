import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Download } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminContext";
import { LoadState, PageTitle, Panel, btnGhost, btnPrimary, download, fmtDay, inputSm } from "@/components/admin/ui";
import { eventScheduleCsv } from "@/lib/admin-logic";
import { SETTING_FIELDS } from "@/lib/content";

export const Route = createFileRoute("/admin/content")({ component: Content });

const GROUPS = [
  { title: "Important dates", tab: "Calendar", keys: ["regOpen", "regClose", "submissionDeadline", "shortlistDate", "eventDate", "finalDate", "awardDate"] },
  { title: "Venue & prizes", tab: "Event", keys: ["venue", "eventTime", "firstPrize", "secondPrize"] },
  { title: "Organiser & contact", tab: "Contact", keys: ["institution", "address", "facultyCoordinator", "facultyPhone", "contactEmail", "studentCoordinators", "contactPhone"] },
];
const SINGLE_DAY_KEYS = ["submissionDeadline", "shortlistDate", "finalDate", "awardDate"] as const;

function Content() {
  const { data, actions } = useAdmin();
  const [vals, setVals] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const settings = data?.settings;
  useEffect(() => { if (settings) setVals(settings); }, [settings]);
  if (!data || !settings) return <><PageTitle num="05" title="Content & Dates" /><LoadState /></>;
  const changed = Object.fromEntries(SETTING_FIELDS.filter((f) => (vals[f.key] ?? "") !== (data.settings[f.key] ?? "")).map((f) => [f.key, vals[f.key] ?? ""]));
  const eventDate = vals["eventDate"] ?? "";
  const datesAligned = !!eventDate && SINGLE_DAY_KEYS.every((key) => vals[key] === eventDate);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!Object.keys(changed).length || saving) return;
    setSaving(true);
    try { await actions.saveSettings(changed); } finally { setSaving(false); }
  };
  return (
    <>
      <PageTitle num="05" title="Content & Dates" intro="Saved changes appear on the public Schedule, Prizes, Contact and home pages. Empty fields show “To be announced”.">
        <button type="button" onClick={() => download("appthon-event-schedule.csv", eventScheduleCsv(data.settings))} className={btnGhost}>
          <Download className="size-4" aria-hidden />Download schedule
        </button>
      </PageTitle>
      <form onSubmit={save} className="space-y-8">
        {GROUPS.map((g) => (
          <Panel key={g.title} title={g.title} tab={g.tab}>
            <div className="grid gap-3 sm:grid-cols-2">
              {SETTING_FIELDS.filter((f) => g.keys.includes(f.key)).map((f) => (
                <div key={f.key}><label htmlFor={`s-${f.key}`} className="mb-1 block text-xs font-medium">{f.label}</label>
                  <input id={`s-${f.key}`} type={f.kind === "date" ? "date" : "text"} disabled={saving} className={inputSm} value={vals[f.key] ?? ""} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} /></div>
              ))}
            </div>
            {g.title === "Important dates" && eventDate && (
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
                <p role="status" className={`w-full text-xs ${datesAligned ? "text-emerald-700" : "text-amber-700"}`}>{datesAligned ? "All one-day milestones match the event date." : "One or more event-day milestones differ from the event date."}</p>
              </div>
            )}
          </Panel>
        ))}
        <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3">
          <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{Object.keys(changed).length ? `${Object.keys(changed).length} unsaved change(s)` : "All changes saved"}</p>
          <button type="submit" disabled={!Object.keys(changed).length || saving} className={btnPrimary}>{saving ? "Saving…" : `Save ${Object.keys(changed).length || ""} change(s)`}</button>
        </div>
      </form>
      <Announcements />
    </>
  );
}

type Draft = { id?: string; title: string; body: string; pinned: boolean; published: boolean };
function Announcements() {
  const { data, actions } = useAdmin();
  const [draft, setDraft] = useState<Draft | null>(null);
  const submit = async (e: FormEvent) => { e.preventDefault(); if (!draft?.title.trim()) return; await actions.saveAnnouncement(draft); setDraft(null); };
  return (
    <Panel title="Competition announcements" tab="Notice board" className="mt-10">
      <ul className="space-y-2">
        {data!.announcements.map((a) => (
          <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-md border border-border p-3">
            <span className="min-w-0"><span className="block font-medium">{a.title} {a.pinned && <span className="eyebrow text-[0.6rem] text-primary">· pinned</span>} {!a.published && <span className="eyebrow text-[0.6rem] text-muted-foreground">· hidden</span>}</span>
              <span className="line-clamp-2 text-sm text-muted-foreground">{a.body}</span><span className="text-xs text-muted-foreground">{fmtDay(a.createdAt)}</span></span>
            <span className="flex gap-2 text-xs"><button className="text-primary hover:underline" onClick={() => setDraft({ id: a.id, title: a.title, body: a.body, pinned: a.pinned, published: a.published })}>Edit</button>
              <button className="text-destructive hover:underline" onClick={() => { if (confirm("Delete this announcement?")) void actions.deleteAnnouncement(a.id); }}>Delete</button></span>
          </li>
        ))}
        {data!.announcements.length === 0 && <li className="text-sm text-muted-foreground">No announcements yet.</li>}
      </ul>
      {draft ? (
        <form onSubmit={submit} className="mt-4 space-y-2 rounded-md border border-dashed border-primary/40 bg-lavender/50 p-3">
          <div><label htmlFor="an-title" className="mb-1 block text-xs font-medium">Title *</label><input id="an-title" required className={inputSm} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></div>
          <div><label htmlFor="an-body" className="mb-1 block text-xs font-medium">Message</label><textarea id="an-body" rows={3} className={inputSm} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></div>
          <div className="flex gap-4 text-sm"><label className="inline-flex items-center gap-1.5"><input type="checkbox" name="published" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} />Show on public site</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" name="pinned" checked={draft.pinned} onChange={(e) => setDraft({ ...draft, pinned: e.target.checked })} />Pin to top</label></div>
          <div className="flex gap-2"><button type="submit" className={btnPrimary}>Save announcement</button><button type="button" className={btnGhost} onClick={() => setDraft(null)}>Cancel</button></div>
        </form>
      ) : <button className={`${btnGhost} mt-4`} onClick={() => setDraft({ title: "", body: "", pinned: false, published: true })}>+ New announcement</button>}
    </Panel>
  );
}
