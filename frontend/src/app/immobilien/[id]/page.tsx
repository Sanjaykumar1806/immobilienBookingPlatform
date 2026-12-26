import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { format } from "date-fns";
import { Bath, BedDouble, CalendarDays, Check, DoorOpen, Layers, MapPin, Ruler, Trees, Zap } from "lucide-react";
import { Gallery } from "@/components/gallery";
import { InquiryForm } from "@/components/inquiry-form";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { ApiError, api } from "@/lib/api";
import { euro, initials, plural, propertyLabel, propertyPrice, roomCount, sqm, toDate } from "@/lib/format";
import type { PropertyDetail } from "@/lib/types";

async function getProperty(id: string) {
  try {
    return await api<PropertyDetail>(`/api/properties/${Number(id)}`);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 422)) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: PageProps<"/immobilien/[id]">): Promise<Metadata> {
  const { id } = await params;
  try {
    const p = await api<PropertyDetail>(`/api/properties/${Number(id)}`);
    return {
      title: `${p.title} · ${p.city}`,
      description: p.description.slice(0, 160),
      openGraph: { images: p.images[0] ? [p.images[0].url] : [] },
    };
  } catch {
    return { title: "Property" };
  }
}

async function PropertyView({ params }: PageProps<"/immobilien/[id]">) {
  const { id } = await params;
  const p = await getProperty(id);
  const isLand = p.property_type === "land";

  const facts = [
    !isLand && { icon: Ruler, label: "Living area", value: sqm(p.living_area) },
    p.plot_area && { icon: Trees, label: "Plot", value: sqm(p.plot_area) },
    !isLand && { icon: DoorOpen, label: "Rooms", value: roomCount(p.rooms) },
    !isLand && p.bedrooms > 0 && { icon: BedDouble, label: "Bedrooms", value: plural(p.bedrooms, "bedroom") },
    !isLand && p.bathrooms > 0 && { icon: Bath, label: "Bathrooms", value: plural(p.bathrooms, "bathroom") },
    p.floor !== null && { icon: Layers, label: "Floor", value: p.floor === 0 ? "Ground floor" : `Floor ${p.floor}` },
    p.year_built && { icon: CalendarDays, label: "Built", value: String(p.year_built) },
    p.energy_class && { icon: Zap, label: "Energy class", value: p.energy_class },
  ].filter(Boolean) as { icon: typeof Ruler; label: string; value: string }[];

  return (
    <>
      <div className="mb-6">
        <span className="mb-3 inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
          {propertyLabel(p.property_type)} · {p.offer_type === "buy" ? "For sale" : "For rent"}
        </span>
        <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">{p.title}</h1>
        <p className="mt-2 flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-4" /> {[p.postal_code, p.city].filter(Boolean).join(" ")}, {p.country}
        </p>
      </div>

      <Gallery images={p.images} title={p.title} />

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex flex-col gap-1.5 rounded-2xl border p-4">
                <Icon className="size-5 text-primary" />
                <span className="text-xs text-muted-foreground">{label}</span>
                <span className="text-sm font-semibold">{value}</span>
              </div>
            ))}
          </div>

          <Separator className="my-10" />
          <h2 className="mb-4 text-xl font-semibold">Description</h2>
          <p className="leading-relaxed whitespace-pre-line text-foreground/85">{p.description}</p>

          {p.features.length > 0 && (
            <>
              <Separator className="my-10" />
              <h2 className="mb-5 text-xl font-semibold">Features</h2>
              <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-3">
                    <Check className="size-4 text-primary" /> {f}
                  </li>
                ))}
              </ul>
            </>
          )}

          <Separator className="my-10" />
          <div className="flex items-center gap-4">
            <Avatar className="size-14">
              {p.owner.avatar_url && <AvatarImage src={p.owner.avatar_url} alt="" />}
              <AvatarFallback>{initials(p.owner.full_name)}</AvatarFallback>
            </Avatar>
            <div>
              <h2 className="text-lg font-semibold">Offered by {p.owner.full_name}</h2>
              <p className="text-sm text-muted-foreground">Listed {format(new Date(p.created_at), "MMMM d, yyyy")}</p>
            </div>
          </div>
        </div>

        <aside>
          <div className="sticky top-24 space-y-6 rounded-3xl border p-6 shadow-xl shadow-black/5">
            <div>
              <p className="text-sm text-muted-foreground">{p.offer_type === "buy" ? "Purchase price" : "Cold rent"}</p>
              <p className="font-heading text-3xl font-semibold">{propertyPrice(p.offer_type, p.price)}</p>
              <dl className="mt-3 space-y-1 text-sm">
                {p.additional_costs && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">{p.offer_type === "buy" ? "Service charge" : "Additional costs"}</dt>
                    <dd>{euro(p.additional_costs)} / month</dd>
                  </div>
                )}
                {p.offer_type === "buy" && !isLand && p.living_area > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Price per m²</dt>
                    <dd>{euro(Number(p.price) / p.living_area)}</dd>
                  </div>
                )}
                {p.offer_type === "rent" && p.additional_costs && (
                  <div className="flex justify-between font-semibold">
                    <dt>Total rent</dt>
                    <dd>{euro(Number(p.price) + Number(p.additional_costs))} / month</dd>
                  </div>
                )}
                {p.available_from && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Available from</dt>
                    <dd>{format(toDate(p.available_from), "MMM d, yyyy")}</dd>
                  </div>
                )}
              </dl>
            </div>
            <Separator />
            <InquiryForm property={p} />
          </div>
        </aside>
      </div>
    </>
  );
}

function PropertySkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-9 w-2/3 rounded-lg bg-muted" />
      <div className="mt-3 h-4 w-1/3 rounded bg-muted" />
      <div className="mt-6 h-[28rem] rounded-3xl bg-muted" />
    </div>
  );
}

export default function PropertyPage(props: PageProps<"/immobilien/[id]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:px-8">
      <Suspense fallback={<PropertySkeleton />}>
        <PropertyView {...props} />
      </Suspense>
    </div>
  );
}
