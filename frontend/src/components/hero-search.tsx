"use client";

import { useState } from "react";
import { Building2, Palmtree, Sparkles } from "lucide-react";
import { FadeIn } from "@/components/motion";
import { PropertySearchBar } from "@/components/property-search-bar";
import { SearchBar } from "@/components/search-bar";
import { cn } from "@/lib/utils";

const MODES = [
  {
    value: "stays",
    label: "Vacation homes",
    icon: Palmtree,
    eyebrow: "Weekend escapes and month-long stays",
    title: "Your next home away from home.",
    text: "Villas, cabins and city apartments for a weekend or a few months. Book in minutes.",
  },
  {
    value: "immobilien",
    label: "Immobilien",
    icon: Building2,
    eyebrow: "Homes and land to buy or rent",
    title: "Find a place to call your own.",
    text: "Apartments, houses and plots for sale or long-term rent. Contact the owner directly.",
  },
] as const;

type Mode = (typeof MODES)[number]["value"];

/** Hero copy and search bar, switchable between vacation stays and Immobilien. */
export function HeroSearch() {
  const [mode, setMode] = useState<Mode>("stays");
  const current = MODES.find((m) => m.value === mode)!;

  return (
    <>
      <FadeIn>
        <div role="tablist" aria-label="What are you looking for?" className="mb-8 inline-flex gap-1 rounded-full border border-white/30 bg-white/10 p-1 backdrop-blur">
          {MODES.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => setMode(value)}
              className={cn(
                "flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition",
                mode === value ? "bg-white text-foreground shadow" : "text-white hover:bg-white/15",
              )}
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>

        <p className="mb-4 flex items-center gap-2 text-sm text-white/90">
          <Sparkles className="size-4" /> {current.eyebrow}
        </p>
        <h1 className="max-w-3xl font-heading text-5xl leading-[1.05] font-semibold tracking-tight text-balance text-white sm:text-6xl lg:text-7xl">
          {current.title}
        </h1>
        <p className="mt-5 max-w-xl text-lg text-white/85">{current.text}</p>
      </FadeIn>
      <FadeIn delay={0.15} className="mt-10 max-w-4xl">
        {mode === "stays" ? <SearchBar /> : <PropertySearchBar />}
      </FadeIn>
    </>
  );
}
