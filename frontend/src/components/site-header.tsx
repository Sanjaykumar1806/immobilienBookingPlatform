"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarHeart, Home, LayoutDashboard, LogOut, Menu, Plus, UserRound } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Static shell shown while the interactive header (which reads the URL) streams in. */
export function HeaderFallback() {
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <div className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        <Logo />
      </div>
    </header>
  );
}

export function SiteHeader() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const overHero = pathname === "/" && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-all duration-300",
        overHero ? "bg-transparent text-white" : "glass border-b text-foreground shadow-sm",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="HeartRoams home">
          <Logo light={overHero} />
        </Link>

        <nav className="hidden items-center gap-1 text-sm font-medium md:flex">
          <Link href="/search" className="rounded-full px-4 py-2 transition hover:bg-black/5 hover:backdrop-blur">
            Explore stays
          </Link>
          <Link
            href="/search?long_term=true"
            className="rounded-full px-4 py-2 transition hover:bg-black/5 hover:backdrop-blur"
          >
            Monthly stays
          </Link>
          <Link href="/immobilien?offer_type=buy" className="rounded-full px-4 py-2 transition hover:bg-black/5 hover:backdrop-blur">
            Buy
          </Link>
          <Link href="/immobilien?offer_type=rent" className="rounded-full px-4 py-2 transition hover:bg-black/5 hover:backdrop-blur">
            Rent
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          {!loading && user?.is_host && (
            <Link
              href="/host/listings/new"
              className={cn(
                "hidden rounded-full px-4 py-2 text-sm font-medium transition sm:inline-flex",
                overHero ? "hover:bg-white/15" : "hover:bg-muted",
              )}
            >
              List a property
            </Link>
          )}
          {!loading && !user && (
            <>
              <Link
                href="/register?host=1"
                className={cn(
                  "hidden rounded-full px-4 py-2 text-sm font-medium transition sm:inline-flex",
                  overHero ? "hover:bg-white/15" : "hover:bg-muted",
                )}
              >
                Become a host
              </Link>
              <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "rounded-full px-5")}>
                Log in
              </Link>
            </>
          )}
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  "flex items-center gap-2 rounded-full border py-1 pr-1 pl-3 transition hover:shadow-md",
                  overHero ? "border-white/40 bg-white/10 backdrop-blur" : "bg-background",
                )}
                aria-label="Account menu"
              >
                <Menu className="size-4" />
                <Avatar className="size-8">
                  {user.avatar_url && <AvatarImage src={user.avatar_url} alt="" />}
                  <AvatarFallback className="bg-primary text-xs text-primary-foreground">
                    {initials(user.full_name)}
                  </AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="text-foreground">
                  <div className="font-semibold">{user.full_name}</div>
                  <div className="truncate font-normal text-muted-foreground">{user.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/trips")}>
                  <CalendarHeart /> My trips
                </DropdownMenuItem>
                {user.is_host ? (
                  <>
                    <DropdownMenuItem onClick={() => router.push("/host")}>
                      <LayoutDashboard /> Host dashboard
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push("/host/listings/new")}>
                      <Plus /> New listing
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem onClick={() => router.push("/host")}>
                    <Home /> Become a host
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => router.push("/account")}>
                  <UserRound /> Account
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => {
                    logout();
                    router.push("/");
                  }}
                >
                  <LogOut /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}
