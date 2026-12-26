import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { format } from "date-fns";
import { Bath, BedDouble, Check, DoorOpen, MapPin, Moon, Star, Users } from "lucide-react";
import { BookingWidget } from "@/components/booking-widget";
import { Gallery } from "@/components/gallery";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { ApiError, api } from "@/lib/api";
import { initials, plural, propertyLabel } from "@/lib/format";
import type { ListingDetail, Page, Review } from "@/lib/types";

async function getListing(id: string) {
  try {
    return await api<ListingDetail>(`/api/listings/${Number(id)}`);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 422)) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: PageProps<"/listings/[id]">): Promise<Metadata> {
  const { id } = await params;
  try {
    const l = await api<ListingDetail>(`/api/listings/${Number(id)}`);
    return {
      title: `${l.title} · ${l.city}`,
      description: l.description.slice(0, 160),
      openGraph: { images: l.images[0] ? [l.images[0].url] : [] },
    };
  } catch {
    return { title: "Stay" };
  }
}

async function ListingView({ params, searchParams }: PageProps<"/listings/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [listing, reviews] = await Promise.all([
    getListing(id),
    api<Page<Review>>(`/api/listings/${Number(id)}/reviews?page_size=6`).catch(() => null),
  ]);
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);

  const facts = [
    { icon: Users, label: plural(listing.max_guests, "guest") },
    { icon: DoorOpen, label: plural(listing.bedrooms, "bedroom") },
    { icon: BedDouble, label: plural(listing.beds, "bed") },
    { icon: Bath, label: plural(listing.bathrooms, "bath") },
  ];

  return (
    <>
      <div className="mb-6">
        <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">{listing.title}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {listing.rating !== null && (
            <span className="flex items-center gap-1 font-medium">
              <Star className="size-4 fill-current" /> {listing.rating.toFixed(2)}
              <a href="#reviews" className="text-muted-foreground underline">
                {plural(listing.review_count, "review")}
              </a>
            </span>
          )}
          <span className="flex items-center gap-1 text-muted-foreground">
            <MapPin className="size-4" /> {listing.city}, {listing.country}
          </span>
        </div>
      </div>

      <Gallery images={listing.images} title={listing.title} />

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">
                {propertyLabel(listing.property_type)} hosted by {listing.host.full_name}
              </h2>
              <p className="mt-1 text-muted-foreground">
                Hosting since {format(new Date(listing.host.created_at), "MMMM yyyy")}
              </p>
            </div>
            <Avatar className="size-14">
              {listing.host.avatar_url && <AvatarImage src={listing.host.avatar_url} alt="" />}
              <AvatarFallback>{initials(listing.host.full_name)}</AvatarFallback>
            </Avatar>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {facts.map(({ icon: Icon, label }) => (
              <div key={label} className="flex flex-col gap-2 rounded-2xl border p-4">
                <Icon className="size-5 text-primary" />
                <span className="text-sm font-medium">{label}</span>
              </div>
            ))}
          </div>

          {(listing.monthly_price || listing.min_nights > 1) && (
            <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-accent p-5 text-accent-foreground">
              {listing.monthly_price && (
                <p className="flex items-center gap-3">
                  <Moon className="size-5 shrink-0" />
                  <span>
                    <strong>Monthly stays welcome.</strong> Stays of 28+ nights use a monthly rate of $
                    {Number(listing.monthly_price).toLocaleString()} per month.
                  </span>
                </p>
              )}
              {listing.min_nights > 1 && <p className="text-sm">Minimum stay: {listing.min_nights} nights.</p>}
            </div>
          )}

          <Separator className="my-10" />
          <h2 className="mb-4 text-xl font-semibold">About this place</h2>
          <p className="leading-relaxed whitespace-pre-line text-foreground/85">{listing.description}</p>

          <Separator className="my-10" />
          <h2 className="mb-5 text-xl font-semibold">What this place offers</h2>
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {listing.amenities.map((a) => (
              <li key={a} className="flex items-center gap-3">
                <Check className="size-4 text-primary" /> {a}
              </li>
            ))}
          </ul>

          <Separator className="my-10" />
          <section id="reviews" className="scroll-mt-24">
            <h2 className="mb-6 flex items-center gap-2 text-xl font-semibold">
              {listing.rating !== null ? (
                <>
                  <Star className="size-5 fill-current" /> {listing.rating.toFixed(2)} · {plural(listing.review_count, "review")}
                </>
              ) : (
                "No reviews yet"
              )}
            </h2>
            <div className="grid gap-8 sm:grid-cols-2">
              {reviews?.items.map((r) => (
                <article key={r.id} className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-11">
                      {r.author.avatar_url && <AvatarImage src={r.author.avatar_url} alt="" />}
                      <AvatarFallback>{initials(r.author.full_name)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-semibold">{r.author.full_name}</div>
                      <div className="text-sm text-muted-foreground">{format(new Date(r.created_at), "MMMM yyyy")}</div>
                    </div>
                  </div>
                  <div className="flex gap-0.5" aria-label={`${r.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} className={`size-3.5 ${i < r.rating ? "fill-foreground" : "text-muted-foreground/40"}`} />
                    ))}
                  </div>
                  <p className="leading-relaxed text-foreground/85">{r.comment}</p>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside>
          <div className="sticky top-24">
            <BookingWidget
              listing={listing}
              initial={{ check_in: str("check_in"), check_out: str("check_out"), guests: Number(str("guests") ?? 1) }}
            />
          </div>
        </aside>
      </div>
    </>
  );
}

function ListingSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-9 w-2/3 rounded-lg bg-muted" />
      <div className="mt-3 h-4 w-1/3 rounded bg-muted" />
      <div className="mt-6 grid h-[28rem] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-3xl">
        <div className="col-span-2 row-span-2 bg-muted" />
        <div className="bg-muted" />
        <div className="bg-muted" />
        <div className="bg-muted" />
        <div className="bg-muted" />
      </div>
    </div>
  );
}

export default function ListingPage(props: PageProps<"/listings/[id]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:px-8">
      <Suspense fallback={<ListingSkeleton />}>
        <ListingView {...props} />
      </Suspense>
    </div>
  );
}
