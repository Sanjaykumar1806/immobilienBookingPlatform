import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingForm } from "@/components/listing-form";

export const metadata: Metadata = { title: "Edit listing" };

async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ListingForm listingId={Number(id)} />;
}

export default function Page({ params }: PageProps<"/host/listings/[id]/edit">) {
  return (
    <Suspense>
      <Edit params={params} />
    </Suspense>
  );
}
