"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { qs } from "@/lib/api";
import { PROPERTY_TYPES } from "@/lib/types";
import { cn } from "@/lib/utils";

const SORTS = [
  { value: "recommended", label: "Recommended" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
  { value: "newest", label: "Newest" },
];

export function SearchFilters({ current }: { current: Record<string, string> }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(current);
  const set = (k: string, v: string | undefined) => setF((prev) => ({ ...prev, [k]: v ?? "" }));

  const go = (next: Record<string, string>) => {
    const rest = { ...next };
    delete rest.page;
    router.push(`/search${qs(rest)}`);
  };

  const activeCount = ["min_price", "max_price", "property_type", "bedrooms", "long_term"].filter((k) => current[k]).length;

  return (
    <div className="flex items-center gap-2">
      <select
        aria-label="Sort by"
        value={current.sort ?? "recommended"}
        onChange={(e) => go({ ...current, sort: e.target.value === "recommended" ? "" : e.target.value })}
        className="h-10 rounded-full border bg-background px-4 text-sm font-medium outline-none hover:border-foreground/40"
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>

      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (o) setF(current);
        }}
      >
        <DialogTrigger className="flex h-10 items-center gap-2 rounded-full border bg-background px-4 text-sm font-medium transition hover:border-foreground/40">
          <SlidersHorizontal className="size-4" /> Filters
          {activeCount > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-foreground text-xs text-background">{activeCount}</span>
          )}
        </DialogTrigger>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Filters</DialogTitle>
          </DialogHeader>

          <div className="space-y-7 py-2">
            <section className="space-y-3">
              <h3 className="font-semibold">Price per night</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="min_price">Minimum ($)</Label>
                  <Input id="min_price" type="number" min={0} value={f.min_price ?? ""} onChange={(e) => set("min_price", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="max_price">Maximum ($)</Label>
                  <Input id="max_price" type="number" min={0} value={f.max_price ?? ""} onChange={(e) => set("max_price", e.target.value)} />
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="font-semibold">Property type</h3>
              <div className="flex flex-wrap gap-2">
                {PROPERTY_TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => set("property_type", f.property_type === t.value ? "" : t.value)}
                    className={cn(
                      "rounded-full border px-4 py-1.5 text-sm transition",
                      f.property_type === t.value ? "border-foreground bg-foreground text-background" : "hover:border-foreground/50",
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="font-semibold">Bedrooms</h3>
              <div className="flex gap-2">
                {["", "1", "2", "3", "4", "5"].map((n) => (
                  <button
                    key={n || "any"}
                    type="button"
                    onClick={() => set("bedrooms", n)}
                    className={cn(
                      "h-10 min-w-12 rounded-full border px-4 text-sm transition",
                      (f.bedrooms ?? "") === n ? "border-foreground bg-foreground text-background" : "hover:border-foreground/50",
                    )}
                  >
                    {n ? `${n}+` : "Any"}
                  </button>
                ))}
              </div>
            </section>

            <label className="flex items-center justify-between gap-4">
              <span>
                <span className="block font-semibold">Monthly stays</span>
                <span className="text-sm text-muted-foreground">Only homes with discounted monthly rates</span>
              </span>
              <Switch checked={f.long_term === "true"} onCheckedChange={(c) => set("long_term", c ? "true" : "")} />
            </label>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button
              variant="ghost"
              onClick={() => {
                const { location, check_in, check_out, guests, sort } = current;
                setOpen(false);
                go({ location, check_in, check_out, guests, sort } as Record<string, string>);
              }}
            >
              Clear all
            </Button>
            <Button
              size="lg"
              className="px-6"
              onClick={() => {
                setOpen(false);
                go(f);
              }}
            >
              Show stays
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
