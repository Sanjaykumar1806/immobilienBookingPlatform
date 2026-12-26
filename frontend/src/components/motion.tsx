import { cn } from "@/lib/utils";

/** CSS-only entrance animation: content is visible even before (or without) JavaScript. */
export function FadeIn({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("animate-in fade-in slide-in-from-bottom-5 fill-mode-both duration-700 ease-out motion-reduce:animate-none", className)}
      style={{ animationDelay: `${delay}s` }}
    >
      {children}
    </div>
  );
}
