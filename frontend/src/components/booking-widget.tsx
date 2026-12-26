"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { addDays, format } from "date-fns";
import type { DateRange, Matcher } from "react-day-picker";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { GuestStepper } from "@/components/search-bar";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { api, qs } from "@/lib/api";
import { money, moneyExact, plural, toDate, toIso } from "@/lib/format";
import type { Booking, DateRangeStr, ListingDetail, Quote } from "@/lib/types";
import { useToday } from "@/hooks/use-today";

type Props = {
  listing: ListingDetail;
  initial: { check_in?: string; check_out?: string; guests?: number };
};

export function BookingWidget({ listing, initial }: Props) {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [booked, setBooked] = useState<DateRangeStr[]>([]);
  const [range, setRange] = useState<DateRange | undefined>(
    initial.check_in && initial.check_out ? { from: toDate(initial.check_in), to: toDate(initial.check_out) } : undefined,
  );
  const [guests, setGuests] = useState(Math.min(Math.max(initial.guests || 1, 1), listing.max_guests));
  const [quoteState, setQuoteState] = useState<{ key: string; quote?: Quote; error?: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [calOpen, setCalOpen] = useState(false);
  const today = useToday();

  useEffect(() => {
    api<DateRangeStr[]>(`/api/listings/${listing.id}/availability`, { auth: false }).then(setBooked).catch(() => {});
  }, [listing.id]);

  // Booked nights are [check_in, check_out): the check-out day itself is free for the next guest.
  const disabled = useMemo<Matcher[]>(
    () => [
      ...(today ? [{ before: today }] : []),
      ...booked.map((b) => ({ from: toDate(b.check_in), to: addDays(toDate(b.check_out), -1) })),
    ],
    [booked, today],
  );

  const checkIn = range?.from ? toIso(range.from) : undefined;
  const checkOut = range?.to && range.from && range.to > range.from ? toIso(range.to) : undefined;

  const quoteKey = checkIn && checkOut ? `${checkIn}|${checkOut}` : null;
  useEffect(() => {
    if (!checkIn || !checkOut) return;
    const key = `${checkIn}|${checkOut}`;
    api<Quote>(`/api/listings/${listing.id}/quote${qs({ check_in: checkIn, check_out: checkOut })}`, { auth: false })
      .then((quote) => setQuoteState({ key, quote }))
      .catch((e) => setQuoteState({ key, error: e.message }));
  }, [checkIn, checkOut, listing.id]);
  // Only show a quote that matches the dates currently selected.
  const current = quoteState && quoteState.key === quoteKey ? quoteState : null;
  const quote = current?.quote ?? null;
  const quoteError = current?.error ?? null;

  const tooShort = quote ? quote.nights < listing.min_nights : false;
  const isOwner = user?.id === listing.host.id;

  async function reserve() {
    if (!checkIn || !checkOut) {
      setCalOpen(true);
      return;
    }
    if (!user) {
      const back = `${pathname}${qs({ check_in: checkIn, check_out: checkOut, guests })}`;
      router.push(`/login?next=${encodeURIComponent(back)}`);
      return;
    }
    setSubmitting(true);
    try {
      const b = await api<Booking>("/api/bookings", {
        method: "POST",
        body: { listing_id: listing.id, check_in: checkIn, check_out: checkOut, guests },
      });
      toast.success("You're booked!", { description: `${listing.title}, ${format(range!.from!, "MMM d")} – ${format(range!.to!, "MMM d")}` });
      router.push(`/trips?booked=${b.id}`);
    } catch (e) {
      toast.error((e as Error).message);
      api<DateRangeStr[]>(`/api/listings/${listing.id}/availability`, { auth: false }).then(setBooked).catch(() => {});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-3xl border bg-card p-6 shadow-xl shadow-black/5">
      <div className="flex items-baseline justify-between">
        <p>
          <span className="text-2xl font-semibold">{money(listing.price_per_night)}</span>
          <span className="text-muted-foreground"> night</span>
        </p>
        {listing.rating !== null && (
          <span className="flex items-center gap-1 text-sm">
            <Star className="size-3.5 fill-current" /> {listing.rating.toFixed(2)}
            <span className="text-muted-foreground">· {plural(listing.review_count, "review")}</span>
          </span>
        )}
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border">
        <Popover open={calOpen} onOpenChange={setCalOpen}>
          <PopoverTrigger className="grid w-full grid-cols-2 text-left">
            <span className="border-r p-3">
              <span className="block text-[0.65rem] font-bold tracking-wide uppercase">Check-in</span>
              <span className="text-sm">{range?.from ? format(range.from, "MMM d, yyyy") : "Add date"}</span>
            </span>
            <span className="p-3">
              <span className="block text-[0.65rem] font-bold tracking-wide uppercase">Checkout</span>
              <span className="text-sm">{checkOut ? format(range!.to!, "MMM d, yyyy") : "Add date"}</span>
            </span>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-3" align="end">
            <Calendar
              mode="range"
              numberOfMonths={2}
              selected={range}
              onSelect={(r) => {
                setRange(r);
                if (r?.from && r.to && r.to > r.from) setCalOpen(false);
              }}
              disabled={disabled}
              excludeDisabled
              className="[--cell-size:--spacing(9)]"
            />
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {listing.min_nights > 1 ? `Minimum stay: ${listing.min_nights} nights` : "Crossed-out dates are booked"}
              </span>
              {range?.from && (
                <button type="button" className="font-semibold underline" onClick={() => setRange(undefined)}>
                  Clear
                </button>
              )}
            </div>
          </PopoverContent>
        </Popover>
        <div className="border-t p-3">
          <GuestStepper value={guests} onChange={setGuests} max={listing.max_guests} />
        </div>
      </div>

      <button
        type="button"
        onClick={reserve}
        disabled={submitting || isOwner || tooShort || !!quoteError}
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-orange-500 font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting && <Loader2 className="size-4 animate-spin" />}
        {isOwner ? "This is your listing" : checkOut ? "Reserve" : "Check availability"}
      </button>

      {tooShort && <p className="mt-3 text-center text-sm text-destructive">Minimum stay is {listing.min_nights} nights.</p>}
      {quoteError && <p className="mt-3 text-center text-sm text-destructive">{quoteError}</p>}

      {quote && !tooShort && (
        <div className="mt-5 space-y-3 text-sm">
          <p className="text-center text-muted-foreground">You won&apos;t be charged yet</p>
          {quote.long_stay_discount && (
            <p className="rounded-lg bg-accent px-3 py-2 text-center font-medium text-accent-foreground">
              Monthly rate applied: {moneyExact(quote.nightly_rate)} / night
            </p>
          )}
          <Row label={`${moneyExact(quote.nightly_rate)} × ${plural(quote.nights, "night")}`} value={moneyExact(quote.subtotal)} />
          {Number(quote.cleaning_fee) > 0 && <Row label="Cleaning fee" value={moneyExact(quote.cleaning_fee)} />}
          <Row label="Service fee" value={moneyExact(quote.service_fee)} />
          <div className="flex justify-between border-t pt-3 text-base font-semibold">
            <span>Total</span>
            <span>{moneyExact(quote.total)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground underline decoration-dotted underline-offset-4">{label}</span>
      <span>{value}</span>
    </div>
  );
}
