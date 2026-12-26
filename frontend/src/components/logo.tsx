import { cn } from "@/lib/utils";

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-orange-400 shadow-md shadow-primary/30">
        <svg viewBox="0 0 24 24" className="size-5 text-white" fill="none" stroke="currentColor" strokeWidth={2.2}>
          <path d="M3 11.5 12 4l9 7.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5.5 10v9.5h13V10" strokeLinejoin="round" />
          <path d="M10 19.5v-4.5a2 2 0 0 1 4 0v4.5" />
        </svg>
      </span>
      <span className={cn("font-heading text-lg leading-none font-semibold tracking-tight", light && "text-white")}>
        HeartRoams
      </span>
    </span>
  );
}
