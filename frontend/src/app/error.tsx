"use client";

import { Button } from "@/components/ui/button";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 pt-24 text-center">
      <h1 className="font-heading text-3xl font-semibold">Something went wrong</h1>
      <p className="max-w-md text-muted-foreground">
        {error.message.includes("fetch") ? "We couldn't reach the server. Please try again in a moment." : "An unexpected error occurred."}
      </p>
      <Button size="lg" className="rounded-full px-6" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
