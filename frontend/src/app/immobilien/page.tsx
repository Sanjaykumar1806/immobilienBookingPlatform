import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { ListingGridSkeleton } from "@/components/listing-card";
import { PropertyCard } from "@/components/property-card";
import { PropertyFilters } from "@/components/property-filters";
import { PropertySearchBar } from "@/components/property-search-bar";
import { api, qs } from "@/lib/api";
import type { OfferType, Page, PropertyCard as Card } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Immobilien: buy or rent" };

type SP = Record<string, string | string[] | undefined>;
const FILTER_KEYS = [
  "offer_type", "location", "property_type", "min_price", "max_price", "min_rooms", "min_area", "sort", "page",
] as const;

function pick(sp: SP): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of FILTER_KEYS) {
    const v = sp[k];
    if (typeof v === "string" && v) out[k] = v;
  }
  if (out.offer_type !== "buy" && out.offer_type !== "rent") delete out.offer_type;
  return out;
}

async function Results({ searchParams }: { searchParams: Promise<SP> }) {
  const params = pick(await searchParams);
  const page = Number(params.page ?? 1);
  let data: Page<Card>;
  try {
    data = await api<Page<Card>>(`/api/properties${qs({ ...params, page_size: 16 })}`);
  } catch (e) {
    return <p className="py-20 text-center text-muted-foreground">{(e as Error).message}</p>;
  }
  const pages = Math.ceil(data.total / data.page_size);
  const what = params.offer_type === "rent" ? "for rent" : params.offer_type === "buy" ? "for sale" : "to buy or rent";

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold">
          {data.total} {data.total === 1 ? "property" : "properties"} {what}
          {params.location ? ` in “${params.location}”` : ""}
        </h1>
        <PropertyFilters current={params} />
      </div>

      {data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed py-24 text-center">
          <SearchX className="size-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold">No matching properties</h2>
          <p className="max-w-sm text-muted-foreground">Try a higher budget, fewer rooms, or a wider area.</p>
          <Link href={`/immobilien${qs({ offer_type: params.offer_type })}`} className="mt-2 font-semibold underline">
            Clear all filters
          </Link>
        </div>
      ) : (
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {data.items.map((p, i) => (
            <PropertyCard key={p.id} property={p} index={i} />
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav className="mt-14 flex justify-center gap-2" aria-label="Pagination">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/immobilien${qs({ ...params, page: p === 1 ? undefined : p })}`}
              aria-current={p === page ? "page" : undefined}
              className={cn(
                "grid size-10 place-items-center rounded-full text-sm font-medium transition",
                p === page ? "bg-foreground text-background" : "hover:bg-muted",
              )}
            >
              {p}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

async function SearchHeader({ searchParams }: { searchParams: Promise<SP> }) {
  const p = pick(await searchParams);
  return (
    <PropertySearchBar
      key={JSON.stringify(p)}
      size="md"
      initial={{
        offer_type: p.offer_type as OfferType | undefined,
        location: p.location,
        property_type: p.property_type,
        max_price: p.max_price,
        min_rooms: p.min_rooms,
      }}
    />
  );
}

export default function ImmobilienPage({ searchParams }: PageProps<"/immobilien">) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:px-8">
      <div className="mx-auto mb-10 max-w-4xl">
        <Suspense fallback={<div className="h-16 rounded-full border bg-muted/40" />}>
          <SearchHeader searchParams={searchParams} />
        </Suspense>
      </div>
      <Suspense fallback={<ListingGridSkeleton count={12} />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
