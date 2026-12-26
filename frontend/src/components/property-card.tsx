import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { imageUrl } from "@/lib/api";
import { plural, propertyLabel, propertyPrice, roomCount, sqm } from "@/lib/format";
import type { PropertyCard as Card } from "@/lib/types";

export function PropertyCard({ property, index = 0 }: { property: Card; index?: number }) {
  const src = imageUrl(property.cover_image);
  const facts =
    property.property_type === "land"
      ? []
      : [
          property.living_area ? sqm(property.living_area) : null,
          property.rooms ? roomCount(property.rooms) : null,
          property.bedrooms ? plural(property.bedrooms, "bedroom") : null,
        ].filter(Boolean);

  return (
    <div
      className="animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-500 ease-out motion-reduce:animate-none"
      style={{ animationDelay: `${(index % 8) * 50}ms` }}
    >
      <Link href={`/immobilien/${property.id}`} className="group block">
        <div className="relative aspect-[4/3.2] overflow-hidden rounded-2xl bg-muted">
          <Image
            src={src}
            alt={property.title}
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-700 ease-out group-hover:scale-105"
            unoptimized={!src.startsWith("https://images.unsplash.com")}
          />
          <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur">
            {propertyLabel(property.property_type)}
          </span>
          <span
            className={
              "absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-semibold shadow-sm " +
              (property.offer_type === "buy" ? "bg-foreground text-background" : "bg-primary text-primary-foreground")
            }
          >
            {property.offer_type === "buy" ? "For sale" : "For rent"}
          </span>
        </div>
        <div className="mt-3 space-y-0.5">
          <p className="text-lg font-semibold">{propertyPrice(property.offer_type, property.price)}</p>
          <h3 className="truncate font-medium">{property.title}</h3>
          <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" /> {property.city}, {property.country}
          </p>
          {facts.length > 0 && <p className="text-sm text-muted-foreground">{facts.join(" · ")}</p>}
        </div>
      </Link>
    </div>
  );
}
