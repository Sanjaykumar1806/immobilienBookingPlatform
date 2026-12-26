import Link from "next/link";
import { Logo } from "@/components/logo";

const columns = [
  {
    title: "Explore",
    links: [
      { href: "/search", label: "All stays" },
      { href: "/search?long_term=true", label: "Monthly stays" },
      { href: "/search?property_type=villa", label: "Villas" },
      { href: "/search?property_type=cabin", label: "Cabins" },
    ],
  },
  {
    title: "Immobilien",
    links: [
      { href: "/immobilien?offer_type=buy", label: "Buy a property" },
      { href: "/immobilien?offer_type=rent", label: "Rent long-term" },
      { href: "/immobilien?property_type=house", label: "Houses" },
      { href: "/immobilien?property_type=apartment", label: "Apartments" },
    ],
  },
  {
    title: "Hosting",
    links: [
      { href: "/register?host=1", label: "Become a host" },
      { href: "/host", label: "Host dashboard" },
      { href: "/host/listings/new", label: "List your property" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/trips", label: "My trips" },
      { href: "/account", label: "Account settings" },
      { href: "/login", label: "Log in" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t bg-secondary/60">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(4,1fr)] lg:px-8">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">
            Holiday homes to book, and homes to buy or rent.
          </p>
        </div>
        {columns.map((c) => (
          <div key={c.title}>
            <h3 className="mb-3 text-sm font-semibold">{c.title}</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="transition hover:text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t py-6 text-center text-xs text-muted-foreground">
        © HeartRoams. All rights reserved.
      </div>
    </footer>
  );
}
