import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useAdmin } from "./AdminContext";
import type { RegStatus } from "@/lib/admin-types";

export const btn = "inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none";
export const btnPrimary = cn(btn, "bg-primary text-primary-foreground hover:bg-primary/90");
export const btnGhost = cn(btn, "border border-border bg-card hover:bg-accent");
export const inputSm = "block w-full rounded-md border border-input bg-card px-3 py-2 text-sm focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-primary/20";

const tone: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  queued: "bg-amber-50 text-amber-800 border-amber-200",
  sending: "bg-violet-50 text-violet-800 border-violet-200",
  approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  sent: "bg-emerald-50 text-emerald-800 border-emerald-200",
  rejected: "bg-red-50 text-red-800 border-red-200",
  failed: "bg-red-50 text-red-800 border-red-200",
};
export function StatusBadge({ status }: { status: string }) {
  return <span className={cn("eyebrow inline-flex items-center rounded-sm border px-1.5 py-0.5 text-[0.65rem]", tone[status] ?? "border-border bg-muted text-muted-foreground")}>{status}</span>;
}

export function PageTitle({ num, title, intro, children }: { num: string; title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 border-b border-border pb-5">
      <div className="min-w-0">
        <p className="eyebrow text-primary">{num}</p>
        <h1 className="mt-1 font-display text-4xl">{title}</h1>
        {intro && <p className="mt-1 text-sm text-muted-foreground">{intro}</p>}
      </div>
      {children && <div className="flex flex-wrap justify-end gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, children, className, tab }: { title?: string; tab?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("relative rounded-lg border border-border bg-card shadow-[var(--shadow-soft)]", className)}>
      {tab && <span className="eyebrow absolute -top-3 left-4 rounded-t-md border border-b-0 border-border bg-lavender px-2 py-0.5 text-[0.62rem] text-primary">{tab}</span>}
      {title && <h2 className="border-b border-border px-4 py-3 font-display text-xl">{title}</h2>}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Info({ label, value }: { label: string; value: ReactNode }) {
  const empty = value === null || value === undefined || value === "";
  return (
    <div className="min-w-0">
      <dt className="eyebrow text-[0.62rem] text-muted-foreground">{label}</dt>
      <dd className={cn("mt-0.5 break-words text-sm", empty && "italic text-muted-foreground")}>{empty ? "Not provided" : value}</dd>
    </div>
  );
}

export function LoadState() {
  const { loading, error } = useAdmin();
  if (error) return <p className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">The admin data couldn't be loaded. Refresh the page to try again.</p>;
  if (loading) return <p className="p-4 text-sm text-muted-foreground">Loading…</p>;
  return null;
}

export const fmtDate = (s: string | null | undefined) => (s ? new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : null);
export const fmtDay = (s: string | null | undefined) => (s ? new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : null);
export const fmtSize = (n: number | null) => (n == null ? null : n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function download(name: string, text: string) {
  downloadBlob(name, new Blob([text], { type: "text/csv;charset=utf-8" }));
}

export function StatusActions({ status, busy = false, onSet }: { status: RegStatus; busy?: boolean; onSet: (s: RegStatus) => void }) {
  const acts: { s: RegStatus; label: string; cls: string }[] = [
    { s: "approved", label: "Approve", cls: "hover:bg-emerald-50 hover:text-emerald-800" },
    { s: "rejected", label: "Reject", cls: "hover:bg-red-50 hover:text-red-800" },
  ];
  return (
    <div className="flex flex-wrap gap-1.5">
      {acts.map((a) => <button key={a.s} disabled={busy || status === a.s} onClick={() => onSet(a.s)} className={cn(btnGhost, "py-1 text-xs", a.cls)}>{a.label}</button>)}
      {status !== "pending" && <button disabled={busy} onClick={() => onSet("pending")} className={cn(btnGhost, "py-1 text-xs")}>Reset to pending</button>}
    </div>
  );
}

