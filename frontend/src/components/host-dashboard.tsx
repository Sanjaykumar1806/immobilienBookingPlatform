"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { isAfter, startOfToday } from "date-fns";
import { CalendarCheck, DollarSign, Eye, EyeOff, Home, Pencil, Plus, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { ListingCard } from "@/components/listing-card";
import { RequireAuth } from "@/components/require-auth";
import { TripCard } from "@/components/trips";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import { money, toDate } from "@/lib/format";
import type { Booking, HostStats, ListingCard as Card } from "@/lib/types";
import { cn } from "@/lib/utils";

export function HostDashboard() {
  return <RequireAuth>{(user) => (user.is_host ? <Dashboard /> : <BecomeHost />)}</RequireAuth>;
}

function BecomeHost() {
  const { updateUser } = useAuth();
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-5 px-4 pt-36 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-accent text-primary">
        <Home className="size-8" />
      </span>
      <h1 className="font-heading text-4xl font-semibold tracking-tight">Turn your place into income</h1>
      <p className="text-lg text-muted-foreground">
        Switch on hosting to list properties, set nightly and monthly prices, and manage reservations.
      </p>
      <Button
        size="lg"
        className="h-12 rounded-full px-8 text-base"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await updateUser({ is_host: true });
            toast.success("Hosting is on! Let's list your first property.");
          } catch (e) {
            toast.error((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        Start hosting
      </Button>
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<HostStats | null>(null);
  const [listings, setListings] = useState<Card[] | null>(null);
  const [bookings, setBookings] = useState<Booking[] | null>(null);

  const load = useCallback(() => {
    Promise.all([
      api<HostStats>("/api/host/stats"),
      api<Card[]>("/api/host/listings"),
      api<Booking[]>("/api/host/bookings"),
    ])
      .then(([s, l, b]) => {
        setStats(s);
        setListings(l);
        setBookings(b);
      })
      .catch((e) => toast.error(e.message));
  }, []);
  useEffect(load, [load]);

  async function toggleActive(l: Card) {
    try {
      await api(`/api/listings/${l.id}`, { method: "PATCH", body: { is_active: !l.is_active } });
      toast.success(l.is_active ? "Listing hidden from search" : "Listing is live");
      load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function cancel(b: Booking) {
    if (!confirm(`Cancel ${b.guest?.full_name}'s reservation? The guest will lose these dates.`)) return;
    try {
      await api(`/api/bookings/${b.id}/cancel`, { method: "POST" });
      toast.success("Reservation cancelled");
      load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const today = startOfToday();
  const tiles = [
    { label: "Earnings", value: stats ? money(stats.earnings) : "–", icon: DollarSign },
    { label: "Upcoming stays", value: stats?.upcoming_bookings ?? "–", icon: CalendarCheck },
    { label: "Total bookings", value: stats?.total_bookings ?? "–", icon: TrendingUp },
    { label: "Active listings", value: stats ? `${stats.active_listings} / ${stats.listings}` : "–", icon: Home },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-widest text-primary uppercase">Host dashboard</p>
          <h1 className="font-heading text-4xl font-semibold tracking-tight">Welcome, {user?.full_name.split(" ")[0]}</h1>
        </div>
        <Link href="/host/listings/new" className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-full px-5")}>
          <Plus /> New listing
        </Link>
      </div>

      <div className="mb-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border bg-card p-5">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              {label} <Icon className="size-4" />
            </div>
            <div className="mt-2 text-3xl font-semibold tabular-nums">{value}</div>
          </div>
        ))}
      </div>

      <Tabs defaultValue="listings">
        <TabsList className="mb-6">
          <TabsTrigger value="listings">Your listings</TabsTrigger>
          <TabsTrigger value="reservations">Reservations</TabsTrigger>
        </TabsList>

        <TabsContent value="listings">
          {listings?.length === 0 && (
            <div className="rounded-3xl border border-dashed py-16 text-center">
              <p className="mb-4 text-muted-foreground">You haven&apos;t listed anything yet.</p>
              <Link href="/host/listings/new" className={cn(buttonVariants(), "rounded-full")}>
                Create your first listing
              </Link>
            </div>
          )}
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {listings?.map((l, i) => (
              <div key={l.id} className="space-y-3">
                <ListingCard listing={l} index={i} />
                <div className="flex gap-2">
                  <Link href={`/host/listings/${l.id}/edit`} className={cn(buttonVariants({ variant: "outline" }), "flex-1")}>
                    <Pencil /> Edit
                  </Link>
                  <Button variant="outline" className="flex-1" onClick={() => toggleActive(l)}>
                    {l.is_active ? (
                      <>
                        <EyeOff /> Hide
                      </>
                    ) : (
                      <>
                        <Eye /> Publish
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="reservations" className="space-y-4">
          {bookings?.length === 0 && <p className="py-10 text-center text-muted-foreground">No reservations yet.</p>}
          {bookings?.map((b) => (
            <TripCard
              key={b.id}
              booking={b}
              showGuest
              actions={
                b.status === "confirmed" && isAfter(toDate(b.check_in), today) ? (
                  <Button variant="outline" onClick={() => cancel(b)}>
                    Cancel
                  </Button>
                ) : undefined
              }
            />
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
