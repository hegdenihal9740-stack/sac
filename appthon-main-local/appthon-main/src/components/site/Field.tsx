import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const inputCls =
  "block w-full rounded-md border border-input bg-card px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-primary/20 aria-[invalid=true]:border-destructive";

export function Field({ id, label, error, hint, children, className }: { id: string; label: string; error?: string | undefined; hint?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-destructive">{error}</p>}
    </div>
  );
}
