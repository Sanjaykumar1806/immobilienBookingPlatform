"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MapPin, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { qs } from "@/lib/api";
import { euro } from "@/lib/format";
import { OFFER_TYPES, type OfferType, REAL_ESTATE_TYPES } from "@/lib/types";
import { cn } from "@/lib/utils";

export type PropertySearchValues = {
  offer_type?: OfferType;
  location?: string;
  property_type?: string;
  max_price?: string;
  min_rooms?: string;
};

const PRICE_STEPS: Record<OfferType, number[]> = {
  buy: [250000, 500000, 750000, 1000000, 1500000, 2500000],
  rent: [800, 1200, 1600, 2000, 3000, 5000],
};

/** Buy / Rent segmented switch. */
export function OfferToggle({
  value,
  onChange,
  className,
}: {
  value: OfferType;
  onChange: (v: OfferType) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label="Buy or rent" className={cn("inline-flex rounded-full bg-muted p-1", className)}>
      {OFFER_TYPES.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full px-4 py-1.5 text-sm font-semibold transition",
            value === o.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PropertySearchBar({
  initial = {},
  size = "lg",
}: {
  initial?: PropertySearchValues;
  size?: "lg" | "md";
}) {
  const router = useRouter();
  const [offer, setOffer] = useState<OfferType>(initial.offer_type ?? "buy");
  const [location, setLocation] = useState(initial.location ?? "");
  const [type, setType] = useState(initial.property_type ?? "");
  const [maxPrice, setMaxPrice] = useState(initial.max_price ?? "");
  const [minRooms, setMinRooms] = useState(initial.min_rooms ?? "");
  const [typeOpen, setTypeOpen] = useState(false);

  const changeOffer = (o: OfferType) => {
    setOffer(o);
    // A purchase budget makes no sense as a monthly rent, and vice versa.
    if (o !== offer) setMaxPrice("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(
      `/immobilien${qs({
        offer_type: offer,
        location: location.trim(),
        property_type: type,
        max_price: maxPrice,
        min_rooms: minRooms,
      })}`,
    );
  };

  const big = size === "lg";
  const cell = cn("flex flex-col items-start rounded-full text-left transition hover:bg-muted/70", big ? "px-6 py-3" : "px-4 py-2");
  const label = "text-xs font-semibold text-foreground";
  const value = "text-sm text-muted-foreground truncate";
  const typeLabel = REAL_ESTATE_TYPES.find((t) => t.value === type)?.label;

  return (
    <form
      onSubmit={submit}
      className={cn(
        "grid w-full items-center rounded-3xl border bg-background shadow-xl shadow-black/5 md:grid-cols-[auto_1.3fr_1fr_1fr_auto] md:rounded-full",
        big ? "p-2" : "p-1.5",
      )}
    >
      <div className={cn("flex items-center", big ? "px-2" : "px-1")}>
        <OfferToggle value={offer} onChange={changeOffer} />
      </div>

      <label className={cn(cell, "cursor-text md:border-l md:rounded-none md:hover:rounded-full")}>
        <span className={label}>Where</span>
        <span className="flex w-full items-center gap-1.5">
          <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City or postal code"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </span>
      </label>

      <Popover open={typeOpen} onOpenChange={setTypeOpen}>
        <PopoverTrigger className={cn(cell, "md:border-l md:rounded-none md:hover:rounded-full")}>
          <span className={label}>Type</span>
          <span className={value}>{typeLabel ?? "Any type"}</span>
        </PopoverTrigger>
        <PopoverContent className="w-64 gap-0.5 p-2" align="center">
          {[{ value: "", label: "Any type" }, ...REAL_ESTATE_TYPES].map((t) => (
            <button
              key={t.value || "any"}
              type="button"
              onClick={() => {
                setType(t.value);
                setTypeOpen(false);
              }}
              className={cn(
                "w-full rounded-lg px-3 py-2 text-left text-sm transition hover:bg-muted",
                type === t.value && "bg-muted font-semibold",
              )}
            >
              {t.label}
            </button>
          ))}
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger className={cn(cell, "md:border-l md:rounded-none md:hover:rounded-full")}>
          <span className={label}>{offer === "rent" ? "Rent & rooms" : "Price & rooms"}</span>
          <span className={value}>
            {[maxPrice ? `up to ${euro(maxPrice)}` : "", minRooms ? `${minRooms}+ rooms` : ""].filter(Boolean).join(" · ") ||
              "Any budget"}
          </span>
        </PopoverTrigger>
        <PopoverContent className="w-80 gap-5 p-5" align="end">
          <div className="space-y-2">
            <div className="text-sm font-semibold">{offer === "rent" ? "Max. monthly rent" : "Max. purchase price"}</div>
            <div className="flex flex-wrap gap-2">
              {["", ...PRICE_STEPS[offer].map(String)].map((p) => (
                <button
                  key={p || "any"}
                  type="button"
                  onClick={() => setMaxPrice(p)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm transition",
                    maxPrice === p ? "border-foreground bg-foreground text-background" : "hover:border-foreground/50",
                  )}
                >
                  {p ? euro(p) : "Any"}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-sm font-semibold">Rooms</div>
            <div className="flex gap-2">
              {["", "1", "2", "3", "4", "5"].map((n) => (
                <button
                  key={n || "any"}
                  type="button"
                  onClick={() => setMinRooms(n)}
                  className={cn(
                    "h-9 min-w-11 rounded-full border px-3 text-sm transition",
                    minRooms === n ? "border-foreground bg-foreground text-background" : "hover:border-foreground/50",
                  )}
                >
                  {n ? `${n}+` : "Any"}
                </button>
              ))}
            </div>
          </div>
        </PopoverContent>
      </Popover>

      <button
        type="submit"
        className={cn(
          "mt-2 flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-orange-500 font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition hover:brightness-110 md:mt-0",
          big ? "h-14 px-7" : "h-11 px-5",
        )}
      >
        <Search className="size-4" />
        <span className={cn(!big && "md:sr-only")}>Search</span>
      </button>
    </form>
  );
}
