"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";
import { MapPin, Minus, Plus, Search } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { qs } from "@/lib/api";
import { toDate, toIso } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useToday } from "@/hooks/use-today";

export type SearchValues = { location?: string; check_in?: string; check_out?: string; guests?: number };

export function GuestStepper({
  value,
  onChange,
  min = 1,
  max = 16,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <div className="flex items-center justify-between gap-6">
      <div>
        <div className="font-medium">Guests</div>
        <div className="text-xs text-muted-foreground">Adults & children</div>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Fewer guests"
          className="grid size-8 place-items-center rounded-full border transition hover:border-foreground disabled:opacity-30"
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
        >
          <Minus className="size-3.5" />
        </button>
        <span className="w-5 text-center tabular-nums">{value}</span>
        <button
          type="button"
          aria-label="More guests"
          className="grid size-8 place-items-center rounded-full border transition hover:border-foreground disabled:opacity-30"
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
        >
          <Plus className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

export function SearchBar({ initial = {}, size = "lg" }: { initial?: SearchValues; size?: "lg" | "md" }) {
  const router = useRouter();
  const [location, setLocation] = useState(initial.location ?? "");
  const [range, setRange] = useState<DateRange | undefined>(
    initial.check_in ? { from: toDate(initial.check_in), to: initial.check_out ? toDate(initial.check_out) : undefined } : undefined,
  );
  const [guests, setGuests] = useState(initial.guests ?? 1);
  const [datesOpen, setDatesOpen] = useState(false);
  const today = useToday();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const complete = range?.from && range.to;
    router.push(
      `/search${qs({
        location: location.trim(),
        check_in: complete ? toIso(range.from!) : undefined,
        check_out: complete ? toIso(range.to!) : undefined,
        guests: guests > 1 ? guests : undefined,
      })}`,
    );
  };

  const big = size === "lg";
  const cell = cn("flex flex-col items-start rounded-full text-left transition hover:bg-muted/70", big ? "px-6 py-3" : "px-4 py-2");
  const label = "text-xs font-semibold text-foreground";
  const value = "text-sm text-muted-foreground truncate";

  return (
    <form
      onSubmit={submit}
      className={cn(
        "grid w-full items-center rounded-3xl border bg-background shadow-xl shadow-black/5 md:grid-cols-[1.4fr_1fr_1fr_auto] md:rounded-full",
        big ? "p-2" : "p-1.5",
      )}
    >
      <label className={cn(cell, "cursor-text")}>
        <span className={label}>Where</span>
        <span className="flex w-full items-center gap-1.5">
          <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Search destinations"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </span>
      </label>

      <Popover open={datesOpen} onOpenChange={setDatesOpen}>
        <PopoverTrigger className={cn(cell, "md:border-l md:rounded-none md:hover:rounded-full")}>
          <span className={label}>Dates</span>
          <span className={value}>
            {range?.from
              ? `${format(range.from, "MMM d")}${range.to ? ` – ${format(range.to, "MMM d")}` : ""}`
              : "Add dates"}
          </span>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-3" align="center">
          <Calendar
            mode="range"
            numberOfMonths={2}
            selected={range}
            onSelect={(r) => {
              setRange(r);
              if (r?.from && r.to && r.from.getTime() !== r.to.getTime()) setDatesOpen(false);
            }}
            disabled={today ? { before: today } : undefined}
            className="[--cell-size:--spacing(9)]"
          />
          {range?.from && (
            <button type="button" className="self-end text-sm font-medium underline" onClick={() => setRange(undefined)}>
              Clear dates
            </button>
          )}
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger className={cn(cell, "md:border-l md:rounded-none md:hover:rounded-full")}>
          <span className={label}>Who</span>
          <span className={value}>{guests > 1 ? `${guests} guests` : "Add guests"}</span>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-5" align="end">
          <GuestStepper value={guests} onChange={setGuests} />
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
