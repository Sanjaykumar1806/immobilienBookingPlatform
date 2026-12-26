import { differenceInCalendarDays, format, parseISO } from "date-fns";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usdCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const money = (v: string | number) => usd.format(Number(v));
export const moneyExact = (v: string | number) => usdCents.format(Number(v));

/** API dates are plain YYYY-MM-DD; parse them as local dates (no timezone shift). */
export const toDate = (iso: string) => parseISO(iso);
export const toIso = (d: Date) => format(d, "yyyy-MM-dd");

export function dateRange(checkIn: string, checkOut: string) {
  const a = toDate(checkIn);
  const b = toDate(checkOut);
  const sameYear = a.getFullYear() === b.getFullYear();
  return `${format(a, sameYear ? "MMM d" : "MMM d, yyyy")} – ${format(b, "MMM d, yyyy")}`;
}

export const nights = (checkIn: string, checkOut: string) =>
  differenceInCalendarDays(toDate(checkOut), toDate(checkIn));

export const propertyLabel = (t: string) => t.replace("_", " ").replace(/^\w/, (c) => c.toUpperCase());

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

// Immobilien are priced in euros.
const eur = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
export const euro = (v: string | number) => eur.format(Number(v));

/** Purchase price, or monthly rent with a "/ month" suffix. */
export const propertyPrice = (offer: "buy" | "rent", v: string | number) =>
  offer === "rent" ? `${euro(v)} / month` : euro(v);

export const sqm = (v: number) => `${v.toLocaleString("en-US", { maximumFractionDigits: 1 })} m²`;

export const roomCount = (n: number) => `${n.toLocaleString("en-US", { maximumFractionDigits: 1 })} ${n === 1 ? "room" : "rooms"}`;
