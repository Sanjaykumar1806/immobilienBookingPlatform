import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 pt-24 text-center">
      <p className="font-heading text-7xl font-semibold text-primary">404</p>
      <h1 className="text-2xl font-semibold">This place isn&apos;t on the map</h1>
      <p className="text-muted-foreground">The page or listing you&apos;re looking for doesn&apos;t exist or was removed.</p>
      <Link href="/search" className={cn(buttonVariants({ size: "lg" }), "mt-2 rounded-full px-6")}>
        Explore stays
      </Link>
    </div>
  );
}
