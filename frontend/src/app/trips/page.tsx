import type { Metadata } from "next";
import { Suspense } from "react";
import { Trips } from "@/components/trips";

export const metadata: Metadata = { title: "Trips" };

export default function Page() {
  return (
    <Suspense>
      <Trips />
    </Suspense>
  );
}
