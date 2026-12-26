import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { ListingCard, ListingGridSkeleton } from "@/components/listing-card";
import { SearchBar } from "@/components/search-bar";
import { SearchFilters } from "@/components/search-filters";
import { api, qs } from "@/lib/api";
import type { ListingCard as Card, Page } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Search stays" };

type SP = Record<string, string | string[] | undefined>;
const FILTER_KEYS = [
  "location", "check_in", "check_out", "guests", "min_price", "max_price",
  "property_type", "bedrooms", "long_term", "sort", "page",
] as const;

function pick(sp: SP): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of FILTER_KEYS) {
    const v = sp[k];
    if (typeof v === "string" && v) out[k] = v;
  }
  return out;
}

async function Results({ searchParams }: { searchParams: Promise<SP> }) {
  const params = pick(await searchParams);
  const page = Number(params.page ?? 1);
  let data: Page<Card>;
  try {
    data = await api<Page<Card>>(`/api/listings${qs({ ...params, page_size: 16 })}`);
  } catch (e) {
    return <p className="py-20 text-center text-muted-foreground">{(e as Error).message}</p>;
  }
  const pages = Math.ceil(data.total / data.page_size);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold">
          {data.total} {data.total === 1 ? "stay" : "stays"}
          {params.location ? ` in “${params.location}”` : ""}
        </h1>
        <SearchFilters current={params} />
      </div>

      {data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed py-24 text-center">
          <SearchX className="size-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold">No exact matches</h2>
          <p className="max-w-sm text-muted-foreground">Try changing your dates, removing filters, or searching a wider area.</p>
          <Link href="/search" className="mt-2 font-semibold underline">
            Clear all filters
          </Link>
        </div>
      ) : (
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {data.items.map((l, i) => (
            <ListingCard
              key={l.id}
              listing={l}
              index={i}
              href={`/listings/${l.id}${qs({ check_in: params.check_in, check_out: params.check_out, guests: params.guests })}`}
            />
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav className="mt-14 flex justify-center gap-2" aria-label="Pagination">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/search${qs({ ...params, page: p === 1 ? undefined : p })}`}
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
    <SearchBar
      key={JSON.stringify(p)}
      size="md"
      initial={{ location: p.location, check_in: p.check_in, check_out: p.check_out, guests: p.guests ? Number(p.guests) : undefined }}
    />
  );
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:px-8">
      <div className="mx-auto mb-10 max-w-3xl">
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
