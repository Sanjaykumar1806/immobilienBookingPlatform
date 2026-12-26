"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { isAfter, isBefore, startOfToday } from "date-fns";
import { CalendarDays, Luggage, Star, Users } from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/require-auth";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { api, imageUrl } from "@/lib/api";
import { dateRange, moneyExact, plural, toDate } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Trips() {
  return <RequireAuth>{() => <TripsInner />}</RequireAuth>;
}

function TripsInner() {
  const sp = useSearchParams();
  const highlight = Number(sp.get("booked"));
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [reviewing, setReviewing] = useState<Booking | null>(null);

  const load = useCallback(() => {
    api<Booking[]>("/api/bookings/me")
      .then(setBookings)
      .catch((e) => toast.error(e.message));
  }, []);
  useEffect(load, [load]);

  const today = startOfToday();
  const upcoming = bookings?.filter((b) => b.status === "confirmed" && !isBefore(toDate(b.check_out), today)) ?? [];
  const past = bookings?.filter((b) => b.status === "confirmed" && isBefore(toDate(b.check_out), today)) ?? [];
  const cancelled = bookings?.filter((b) => b.status === "cancelled") ?? [];

  async function cancel(b: Booking) {
    if (!confirm(`Cancel your stay at ${b.listing?.title}?`)) return;
    try {
      await api(`/api/bookings/${b.id}/cancel`, { method: "POST" });
      toast.success("Booking cancelled");
      load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pt-24 sm:px-6 lg:px-8">
      <h1 className="mb-8 font-heading text-4xl font-semibold tracking-tight">Trips</h1>
      {bookings === null ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed py-20 text-center">
          <Luggage className="size-10 text-muted-foreground" />
          <h2 className="text-xl font-semibold">No trips booked… yet!</h2>
          <p className="text-muted-foreground">Time to dust off your bags and start planning your next adventure.</p>
          <Link href="/search" className={cn(buttonVariants({ size: "lg" }), "rounded-full px-6")}>
            Start searching
          </Link>
        </div>
      ) : (
        <Tabs defaultValue="upcoming">
          <TabsList className="mb-6">
            <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
            <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled ({cancelled.length})</TabsTrigger>
          </TabsList>
          {(
            [
              ["upcoming", upcoming],
              ["past", past],
              ["cancelled", cancelled],
            ] as const
          ).map(([key, list]) => (
            <TabsContent key={key} value={key} className="space-y-4">
              {list.length === 0 && <p className="py-10 text-center text-muted-foreground">Nothing here.</p>}
              {list.map((b) => (
                <TripCard
                  key={b.id}
                  booking={b}
                  highlight={b.id === highlight}
                  actions={
                    <>
                      {key === "upcoming" && isAfter(toDate(b.check_in), today) && (
                        <Button variant="outline" onClick={() => cancel(b)}>
                          Cancel booking
                        </Button>
                      )}
                      {key === "past" &&
                        (b.has_review ? (
                          <Badge variant="secondary">
                            <Star className="fill-current" /> Reviewed
                          </Badge>
                        ) : (
                          <Button onClick={() => setReviewing(b)}>Leave a review</Button>
                        ))}
                    </>
                  }
                />
              ))}
            </TabsContent>
          ))}
        </Tabs>
      )}

      <ReviewDialog
        booking={reviewing}
        onClose={() => setReviewing(null)}
        onDone={() => {
          setReviewing(null);
          load();
        }}
      />
    </div>
  );
}

export function TripCard({
  booking: b,
  actions,
  highlight,
  showGuest,
}: {
  booking: Booking;
  actions?: React.ReactNode;
  highlight?: boolean;
  showGuest?: boolean;
}) {
  const cover = imageUrl(b.listing?.cover_image);
  return (
    <div
      className={cn(
        "flex flex-col gap-5 rounded-2xl border bg-card p-4 transition sm:flex-row sm:items-center",
        highlight && "ring-2 ring-primary",
      )}
    >
      <Link href={`/listings/${b.listing_id}`} className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl sm:w-44">
        <Image src={cover} alt="" fill sizes="176px" className="object-cover" unoptimized={!cover.startsWith("https://images.unsplash.com")} />
      </Link>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center gap-2">
          <Link href={`/listings/${b.listing_id}`} className="truncate text-lg font-semibold hover:underline">
            {b.listing?.title}
          </Link>
          {b.status === "cancelled" && <Badge variant="destructive">Cancelled</Badge>}
          {highlight && <Badge>Just booked</Badge>}
        </div>
        <p className="text-sm text-muted-foreground">
          {b.listing?.city}, {b.listing?.country}
        </p>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-4 text-muted-foreground" /> {dateRange(b.check_in, b.check_out)}
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="size-4 text-muted-foreground" /> {plural(b.guests, "guest")}
          </span>
        </p>
        {showGuest && b.guest && (
          <p className="text-sm">
            Guest: <span className="font-medium">{b.guest.full_name}</span>{" "}
            <span className="text-muted-foreground">({b.guest.email})</span>
          </p>
        )}
        <p className="text-sm font-semibold">{moneyExact(b.total_price)} total</p>
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}

function ReviewDialog({ booking, onClose, onDone }: { booking: Booking | null; onClose: () => void; onDone: () => void }) {
  return (
    <Dialog open={!!booking} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        {booking && <ReviewForm key={booking.id} booking={booking} onClose={onClose} onDone={onDone} />}
      </DialogContent>
    </Dialog>
  );
}

function ReviewForm({ booking, onClose, onDone }: { booking: Booking; onClose: () => void; onDone: () => void }) {
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    setSaving(true);
    try {
      await api("/api/reviews", { method: "POST", body: { booking_id: booking.id, rating, comment } });
      toast.success("Thanks for your review!");
      onDone();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
        <DialogHeader>
          <DialogTitle>How was your stay?</DialogTitle>
          <DialogDescription>{booking.listing?.title}</DialogDescription>
        </DialogHeader>
        <div className="flex justify-center gap-1 py-2" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} stars`} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)}>
              <Star
                className={cn(
                  "size-9 transition",
                  n <= (hover || rating) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40",
                )}
              />
            </button>
          ))}
        </div>
        <Textarea
          rows={5}
          placeholder="Tell future guests what you loved…"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving || comment.trim().length < 5}>
            Submit review
          </Button>
        </DialogFooter>
    </>
  );
}
