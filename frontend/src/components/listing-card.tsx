"use client";

import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { imageUrl } from "@/lib/api";
import { money, plural, propertyLabel } from "@/lib/format";
import type { ListingCard as Card } from "@/lib/types";

export function ListingCard({ listing, index = 0, href }: { listing: Card; index?: number; href?: string }) {
  const src = imageUrl(listing.cover_image);
  return (
    <div
      className="animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-500 ease-out motion-reduce:animate-none"
      style={{ animationDelay: `${(index % 8) * 50}ms` }}
    >
      <Link href={href ?? `/listings/${listing.id}`} className="group block">
        <div className="relative aspect-[4/3.6] overflow-hidden rounded-2xl bg-muted">
          <Image
            src={src}
            alt={listing.title}
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-700 ease-out group-hover:scale-105"
            unoptimized={!src.startsWith("https://images.unsplash.com")}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
          <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur">
            {propertyLabel(listing.property_type)}
          </span>
          {listing.monthly_price && (
            <span className="absolute top-3 right-3 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow-sm">
              Monthly deals
            </span>
          )}
          {!listing.is_active && (
            <span className="absolute inset-x-3 bottom-3 rounded-lg bg-black/70 px-3 py-1.5 text-center text-xs font-medium text-white">
              Hidden from guests
            </span>
          )}
        </div>
        <div className="mt-3 space-y-0.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate font-semibold">
              {listing.city}, {listing.country}
            </h3>
            {listing.rating !== null ? (
              <span className="flex shrink-0 items-center gap-1 text-sm">
                <Star className="size-3.5 fill-current" />
                {listing.rating.toFixed(2)}
                <span className="text-muted-foreground">({listing.review_count})</span>
              </span>
            ) : (
              <span className="shrink-0 text-sm font-medium text-primary">New</span>
            )}
          </div>
          <p className="truncate text-sm text-muted-foreground">{listing.title}</p>
          <p className="text-sm text-muted-foreground">
            {plural(listing.bedrooms, "bedroom")} · {plural(listing.max_guests, "guest")}
          </p>
          <p className="pt-1">
            <span className="font-semibold">{money(listing.price_per_night)}</span>
            <span className="text-muted-foreground"> night</span>
          </p>
        </div>
      </Link>
    </div>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[4/3.6] rounded-2xl bg-muted" />
      <div className="mt-3 h-4 w-2/3 rounded bg-muted" />
      <div className="mt-2 h-3 w-1/2 rounded bg-muted" />
      <div className="mt-2 h-3 w-1/3 rounded bg-muted" />
    </div>
  );
}

export function ListingGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <ListingCardSkeleton key={i} />
      ))}
    </div>
  );
}
