import { cn } from "@/lib/utils";

/** EU Cop mark: a badge-shaped shield in EU blue with one gold star. Not the EU emblem. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 36"
      aria-hidden="true"
      className={cn("h-8 w-auto", className)}
    >
      <path
        d="M16 1.5 29 6v11.2c0 8.1-5.4 14.6-13 17.3C8.4 31.8 3 25.3 3 17.2V6L16 1.5Z"
        fill="#003399"
      />
      <path
        d="M16 4.6 26.2 8.2v9c0 6.6-4.3 11.9-10.2 14.2C10.1 29.1 5.8 23.8 5.8 17.2v-9L16 4.6Z"
        fill="none"
        stroke="#FFCC00"
        strokeOpacity="0.35"
        strokeWidth="0.8"
      />
      <path
        d="m16 10.2 1.85 3.9 4.25.55-3.12 2.95.8 4.22L16 19.75l-3.78 2.07.8-4.22-3.12-2.95 4.25-.55L16 10.2Z"
        fill="#FFCC00"
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Mark />
      <span className="text-[1.15rem] font-bold tracking-[-0.02em] text-ink">
        EU Cop
      </span>
    </span>
  );
}
