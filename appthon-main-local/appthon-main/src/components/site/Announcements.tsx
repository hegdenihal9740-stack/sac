import { useSuspenseQuery } from "@tanstack/react-query";
import { Pin, Megaphone } from "lucide-react";
import { announcementsQuery } from "@/lib/public-data";

export function AnnouncementList() {
  const { data } = useSuspenseQuery(announcementsQuery);
  if (!Array.isArray(data)) {
    return (
      <p role="alert" className="rounded-lg border border-destructive/30 bg-card p-6 text-sm text-destructive">
        Updates are temporarily unavailable because the Appthon API did not return valid announcement data.
      </p>
    );
  }
  if (data.length === 0) {
    return (
      <div className="flex items-start gap-4 rounded-lg border border-dashed border-lavender-deep bg-card p-6">
        <Megaphone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <div>
          <p className="font-medium">No announcements yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">Updates from the organisers will appear here as soon as they are published.</p>
        </div>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-border border-y border-border">
      {data.map((a) => (
        <li key={a.id} className={a.pinned ? "bg-lavender px-4 py-6 sm:px-6" : "px-4 py-6 sm:px-6"}>
          <div className="flex flex-wrap items-center gap-3">
            {a.pinned && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 eyebrow text-primary-foreground">
                <Pin className="size-3" aria-hidden /> Pinned
              </span>
            )}
            <time className="eyebrow text-muted-foreground" dateTime={a.created_at}>
              {new Date(a.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            </time>
          </div>
          <h3 className="mt-2 font-display text-2xl">{a.title}</h3>
          {a.body && <p className="mt-2 max-w-3xl whitespace-pre-line text-muted-foreground">{a.body}</p>}
        </li>
      ))}
    </ul>
  );
}
