import { cn } from "@/lib/utils";

/** PioCamp wordmark with a small amber sun-over-tent mark. */
export function Logo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 shrink-0">
        <circle cx="21" cy="10" r="5" fill="#F5A623" />
        <path d="M4 27 L14 11 L24 27 Z" fill={onDark ? "#FFFFFF" : "#1C2B4A"} />
        <path d="M14 27 L14 19 L18 27 Z" fill="#F5A623" />
      </svg>
      <span className={cn("font-serif text-2xl leading-none", onDark ? "text-white" : "text-navy")}>PioCamp</span>
    </span>
  );
}
