import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BadgeCheck, CalendarRange, ShieldCheck } from "lucide-react";
import { ListingCard, ListingGridSkeleton } from "@/components/listing-card";
import { FadeIn } from "@/components/motion";
import { HeroSearch } from "@/components/hero-search";
import { PropertyCard } from "@/components/property-card";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { ListingCard as Card, Page, PropertyCard as PCard } from "@/lib/types";
import { cn } from "@/lib/utils";

const HERO = "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=2400&q=80";

const categories = [
  { type: "villa", label: "Villas", emoji: "🏛️" },
  { type: "beach_house", label: "Beachfront", emoji: "🏖️" },
  { type: "cabin", label: "Cabins", emoji: "🌲" },
  { type: "cottage", label: "Cottages", emoji: "🏡" },
  { type: "apartment", label: "Apartments", emoji: "🏙️" },
  { type: "loft", label: "Lofts", emoji: "🧱" },
  { type: "condo", label: "Condos", emoji: "🌇" },
  { type: "house", label: "Houses", emoji: "🏠" },
];

async function ListingRow({ query }: { query: string }) {
  let data: Page<Card>;
  try {
    data = await api<Page<Card>>(`/api/listings${query}`);
  } catch {
    return (
      <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
        Couldn&apos;t load stays right now. Is the API running on port 8000?
      </p>
    );
  }
  return (
    <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
      {data.items.map((l, i) => (
        <ListingCard key={l.id} listing={l} index={i} />
      ))}
    </div>
  );
}

async function PropertyRow({ query }: { query: string }) {
  let data: Page<PCard>;
  try {
    data = await api<Page<PCard>>(`/api/properties${query}`);
  } catch {
    return (
      <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
        Couldn&apos;t load properties right now. Is the API running on port 8000?
      </p>
    );
  }
  return (
    <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
      {data.items.map((p, i) => (
        <PropertyCard key={p.id} property={p} index={i} />
      ))}
    </div>
  );
}

function SectionHeader({ eyebrow, title, href }: { eyebrow: string; title: string; href: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">{eyebrow}</p>
        <h2 className="mt-1 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
      </div>
      <Link href={href} className="hidden items-center gap-1 text-sm font-semibold hover:underline sm:flex">
        Show all <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative isolate flex h-[92vh] min-h-[620px] max-h-[920px] items-center overflow-hidden">
        <Image src={HERO} alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/25 to-black/60" />
        <div className="mx-auto w-full max-w-6xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
          <HeroSearch />
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="scrollbar-none -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
          {categories.map((c) => (
            <Link
              key={c.type}
              href={`/search?property_type=${c.type}`}
              className="flex shrink-0 items-center gap-2 rounded-full border bg-background px-5 py-2.5 text-sm font-medium shadow-sm transition hover:-translate-y-0.5 hover:border-foreground/30 hover:shadow-md"
            >
              <span className="text-lg">{c.emoji}</span> {c.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <SectionHeader eyebrow="Guest favorites" title="Top-rated places to stay" href="/search?sort=rating" />
        <Suspense fallback={<ListingGridSkeleton />}>
          <ListingRow query="?sort=rating&page_size=8" />
        </Suspense>
      </section>

      {/* Value props */}
      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 rounded-[2rem] bg-secondary p-8 sm:p-12 md:grid-cols-3">
          {[
            { icon: CalendarRange, title: "Short or long stays", text: "Book a weekend, or save with monthly rates on stays of 28 nights or more." },
            { icon: ShieldCheck, title: "No double bookings", text: "Calendars update in real time, so once dates are yours, nobody else can book them." },
            { icon: BadgeCheck, title: "Real reviews", text: "Only guests who completed a stay can leave a review." },
          ].map(({ icon: Icon, title, text }, i) => (
            <FadeIn key={title} delay={i * 0.08} className="space-y-3">
              <span className="grid size-12 place-items-center rounded-2xl bg-background text-primary shadow-sm">
                <Icon className="size-6" />
              </span>
              <h3 className="font-heading text-xl font-semibold">{title}</h3>
              <p className="text-muted-foreground">{text}</p>
            </FadeIn>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:px-8">
        <SectionHeader eyebrow="Stay longer, pay less" title="Homes for long stays" href="/search?long_term=true" />
        <Suspense fallback={<ListingGridSkeleton count={4} />}>
          <ListingRow query="?long_term=true&sort=newest&page_size=4" />
        </Suspense>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:px-8">
        <SectionHeader eyebrow="Immobilien" title="New homes for sale" href="/immobilien?offer_type=buy" />
        <Suspense fallback={<ListingGridSkeleton count={4} />}>
          <PropertyRow query="?offer_type=buy&page_size=4" />
        </Suspense>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:px-8">
        <SectionHeader eyebrow="Immobilien" title="Apartments and houses to rent" href="/immobilien?offer_type=rent" />
        <Suspense fallback={<ListingGridSkeleton count={4} />}>
          <PropertyRow query="?offer_type=rent&page_size=4" />
        </Suspense>
      </section>

      {/* Host CTA */}
      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-foreground px-8 py-16 text-background sm:px-14">
          <div className="absolute -top-24 -right-24 -z-10 size-96 rounded-full bg-primary/40 blur-3xl" />
          <div className="absolute -bottom-32 left-1/3 -z-10 size-80 rounded-full bg-orange-400/30 blur-3xl" />
          <div className="max-w-xl space-y-5">
            <h2 className="font-heading text-4xl font-semibold tracking-tight">Have a place to share? Start hosting.</h2>
            <p className="text-background/75">
              List your home in minutes, set nightly and monthly prices, and manage every booking from one dashboard.
            </p>
            <Link href="/register?host=1" className={cn(buttonVariants({ size: "lg" }), "h-12 rounded-full px-7 text-base")}>
              Become a host <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
