"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, imageUrl } from "@/lib/api";
import { AMENITIES, PROPERTY_TYPES, type ListingDetail, type ListingImage } from "@/lib/types";
import { cn } from "@/lib/utils";

type FormState = {
  title: string;
  description: string;
  property_type: string;
  address: string;
  city: string;
  country: string;
  price_per_night: string;
  monthly_price: string;
  cleaning_fee: string;
  max_guests: string;
  bedrooms: string;
  beds: string;
  bathrooms: string;
  min_nights: string;
  amenities: string[];
};

const EMPTY: FormState = {
  title: "", description: "", property_type: "house", address: "", city: "", country: "",
  price_per_night: "", monthly_price: "", cleaning_fee: "0", max_guests: "2", bedrooms: "1",
  beds: "1", bathrooms: "1", min_nights: "1", amenities: ["Wifi", "Kitchen"],
};

function fromListing(l: ListingDetail): FormState {
  return {
    title: l.title, description: l.description, property_type: l.property_type, address: l.address,
    city: l.city, country: l.country, price_per_night: String(Number(l.price_per_night)),
    monthly_price: l.monthly_price ? String(Number(l.monthly_price)) : "",
    cleaning_fee: String(Number(l.cleaning_fee)), max_guests: String(l.max_guests),
    bedrooms: String(l.bedrooms), beds: String(l.beds), bathrooms: String(l.bathrooms),
    min_nights: String(l.min_nights), amenities: l.amenities,
  };
}

export function ListingForm({ listingId }: { listingId?: number }) {
  return (
    <RequireAuth>
      {(user) =>
        user.is_host ? (
          <FormInner listingId={listingId} />
        ) : (
          <p className="pt-36 text-center text-muted-foreground">Turn on hosting from your dashboard to create listings.</p>
        )
      }
    </RequireAuth>
  );
}

function Field({ label, children, hint, className }: { label: string; children: React.ReactNode; hint?: string; className?: string }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function FormInner({ listingId }: { listingId?: number }) {
  const router = useRouter();
  const editing = listingId !== undefined;
  const [f, setF] = useState<FormState>(EMPTY);
  const [images, setImages] = useState<ListingImage[]>([]);
  const [pending, setPending] = useState<File[]>([]);
  const [loaded, setLoaded] = useState(!editing);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) return;
    api<ListingDetail>(`/api/listings/${listingId}`)
      .then((l) => {
        setF(fromListing(l));
        setImages(l.images);
        setLoaded(true);
      })
      .catch((e) => toast.error(e.message));
  }, [editing, listingId]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((p) => ({ ...p, [k]: v }));
  const text = (k: keyof FormState) => ({
    value: f[k] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value as never),
  });

  async function deleteImage(img: ListingImage) {
    try {
      await api(`/api/listings/${listingId}/images/${img.id}`, { method: "DELETE" });
      setImages((list) => list.filter((i) => i.id !== img.id));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const body = {
      ...f,
      price_per_night: Number(f.price_per_night),
      monthly_price: f.monthly_price ? Number(f.monthly_price) : null,
      cleaning_fee: Number(f.cleaning_fee || 0),
      max_guests: Number(f.max_guests),
      bedrooms: Number(f.bedrooms),
      beds: Number(f.beds),
      bathrooms: Number(f.bathrooms),
      min_nights: Number(f.min_nights),
    };
    try {
      const saved = await api<ListingDetail>(editing ? `/api/listings/${listingId}` : "/api/listings", {
        method: editing ? "PATCH" : "POST",
        body,
      });
      if (pending.length) {
        const fd = new FormData();
        pending.forEach((file) => fd.append("files", file));
        await api(`/api/listings/${saved.id}/images`, { method: "POST", body: fd });
      }
      toast.success(editing ? "Listing updated" : "Your listing is live!");
      router.push(`/listings/${saved.id}`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this listing permanently?")) return;
    try {
      await api(`/api/listings/${listingId}`, { method: "DELETE" });
      toast.success("Listing deleted");
      router.push("/host");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  if (!loaded) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl space-y-10 px-4 pt-24 sm:px-6">
      <div>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">{editing ? "Edit listing" : "New listing"}</p>
        <h1 className="font-heading text-4xl font-semibold tracking-tight">
          {editing ? f.title || "Edit listing" : "Tell guests about your place"}
        </h1>
      </div>

      <section className="space-y-5">
        <h2 className="text-xl font-semibold">Basics</h2>
        <Field label="Title">
          <Input required minLength={5} maxLength={150} placeholder="Sunny villa with ocean views" {...text("title")} />
        </Field>
        <Field label="Description" hint="At least 20 characters. What makes your place special?">
          <Textarea required minLength={20} rows={6} {...text("description")} />
        </Field>
        <Field label="Property type">
          <div className="flex flex-wrap gap-2">
            {PROPERTY_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => set("property_type", t.value)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm transition",
                  f.property_type === t.value ? "border-foreground bg-foreground text-background" : "hover:border-foreground/50",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </Field>
      </section>

      <section className="space-y-5">
        <h2 className="text-xl font-semibold">Location</h2>
        <Field label="Street address">
          <Input required {...text("address")} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="City">
            <Input required {...text("city")} />
          </Field>
          <Field label="Country">
            <Input required {...text("country")} />
          </Field>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-xl font-semibold">Space</h2>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-5">
          {(
            [
              ["max_guests", "Guests", 1],
              ["bedrooms", "Bedrooms", 0],
              ["beds", "Beds", 1],
              ["bathrooms", "Bathrooms", 0],
              ["min_nights", "Min. nights", 1],
            ] as const
          ).map(([k, label, min]) => (
            <Field key={k} label={label}>
              <Input type="number" required min={min} {...text(k)} />
            </Field>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-xl font-semibold">Pricing</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Price per night ($)">
            <Input type="number" required min={1} step="0.01" {...text("price_per_night")} />
          </Field>
          <Field label="Monthly price ($)" hint="Optional. Used for stays of 28+ nights.">
            <Input type="number" min={1} step="0.01" {...text("monthly_price")} />
          </Field>
          <Field label="Cleaning fee ($)">
            <Input type="number" min={0} step="0.01" {...text("cleaning_fee")} />
          </Field>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-xl font-semibold">Amenities</h2>
        <div className="flex flex-wrap gap-2">
          {AMENITIES.map((a) => {
            const on = f.amenities.includes(a);
            return (
              <button
                key={a}
                type="button"
                onClick={() => set("amenities", on ? f.amenities.filter((x) => x !== a) : [...f.amenities, a])}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm transition",
                  on ? "border-primary bg-accent font-medium text-accent-foreground" : "hover:border-foreground/50",
                )}
              >
                {a}
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-xl font-semibold">Photos</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((img) => (
            <div key={img.id} className="group relative aspect-square overflow-hidden rounded-xl bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageUrl(img.url)} alt="" className="size-full object-cover" />
              <button
                type="button"
                onClick={() => deleteImage(img)}
                className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-background/90 opacity-0 shadow transition group-hover:opacity-100"
                aria-label="Delete photo"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
          {pending.map((file, i) => (
            <div key={`${file.name}-${i}`} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={URL.createObjectURL(file)} alt="" className="size-full object-cover opacity-80" />
              <span className="absolute bottom-2 left-2 rounded bg-background/90 px-2 py-0.5 text-xs">Not uploaded yet</span>
              <button
                type="button"
                onClick={() => setPending((p) => p.filter((_, j) => j !== i))}
                className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-background/90 shadow"
                aria-label="Remove photo"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-sm text-muted-foreground transition hover:border-primary hover:text-primary"
          >
            <ImagePlus className="size-6" /> Add photos
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          onChange={(e) => {
            setPending((p) => [...p, ...Array.from(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
        <p className="text-xs text-muted-foreground">JPEG, PNG or WebP, up to 10 MB each. The first photo is the cover.</p>
      </section>

      <div className="sticky bottom-0 -mx-4 flex items-center justify-between gap-3 border-t bg-background/90 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
        {editing ? (
          <Button type="button" variant="destructive" onClick={remove}>
            Delete listing
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={saving} className="px-6">
            {saving && <Loader2 className="animate-spin" />}
            {editing ? "Save changes" : "Publish listing"}
          </Button>
        </div>
      </div>
    </form>
  );
}
