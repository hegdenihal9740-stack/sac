import { cn } from "@/lib/utils";

/**
 * Official Appthon logo, served from public/ so it shows on the local dev
 * server, in preview and when published. invert uses the white-lettering
 * version for dark surfaces.
 */
export function Wordmark({
  className,
  invert = false,
  variant = "full",
}: {
  className?: string;
  invert?: boolean;
  variant?: "compact" | "full";
}) {
  const src =
    variant === "compact"
      ? `${import.meta.env.BASE_URL}appthon-logo-compact.png`
      : invert
        ? `${import.meta.env.BASE_URL}appthon-logo-light.png`
        : `${import.meta.env.BASE_URL}appthon-logo.png`;

  return (
    <img
      src={src}
      alt="Appthon"
      width={1757}
      height={389}
      className={cn("h-10 w-auto", className)}
    />
  );
}

export function Seal({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={cn("text-primary", className)} aria-hidden>
      <defs>
        <path id="seal-c" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" />
      </defs>
      <circle cx="60" cy="60" r="57" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="60" cy="60" r="33" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
      <text fontFamily="Space Grotesk, sans-serif" fontSize="9.5" letterSpacing="3.2" fill="currentColor">
        <textPath href="#seal-c">IDEA · APPLICATION · IMPACT · RECOGNITION ·</textPath>
      </text>
      <text x="60" y="68" textAnchor="middle" fontFamily="Unbounded, sans-serif" fontWeight="700" fontSize="26" fill="currentColor">A</text>
    </svg>
  );
}
