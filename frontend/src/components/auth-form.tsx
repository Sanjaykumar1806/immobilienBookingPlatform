"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const SIDE_IMAGE = "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1400&q=80";

/** Only allow same-site relative redirects. */
function safeNext(next: string | null, fallback: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", is_host: sp.get("host") === "1" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const user =
        mode === "login" ? await login(form.email, form.password) : await register(form);
      toast.success(mode === "login" ? `Welcome back, ${user.full_name.split(" ")[0]}!` : "Your account is ready!");
      router.push(safeNext(sp.get("next"), user.is_host && mode === "register" ? "/host" : "/"));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const isLogin = mode === "login";
  const nextQs = sp.get("next") ? `?next=${encodeURIComponent(sp.get("next")!)}` : "";

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex items-center justify-center px-4 pt-24 pb-12 sm:px-8">
        <form onSubmit={submit} className="w-full max-w-sm space-y-6">
          <div>
            <h1 className="font-heading text-4xl font-semibold tracking-tight">
              {isLogin ? "Welcome back" : "Create your account"}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {isLogin ? "Log in to book stays and manage your trips." : "Book unique homes, or list your own in minutes."}
            </p>
          </div>

          {!isLogin && (
            <div className="space-y-1.5">
              <Label htmlFor="full_name">Full name</Label>
              <Input id="full_name" required autoComplete="name" className="h-11" value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required autoComplete="email" className="h-11" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required minLength={isLogin ? 1 : 8}
              autoComplete={isLogin ? "current-password" : "new-password"} className="h-11" value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} />
            {!isLogin && <p className="text-xs text-muted-foreground">At least 8 characters.</p>}
          </div>

          {!isLogin && (
            <label className="flex items-center justify-between gap-4 rounded-xl border p-4">
              <span>
                <span className="block font-medium">I want to host</span>
                <span className="text-sm text-muted-foreground">List properties and accept bookings</span>
              </span>
              <Switch checked={form.is_host} onCheckedChange={(c) => setForm({ ...form, is_host: c })} />
            </label>
          )}

          {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

          <Button type="submit" size="lg" disabled={loading} className="h-12 w-full rounded-xl text-base">
            {loading && <Loader2 className="animate-spin" />}
            {isLogin ? "Log in" : "Sign up"}
          </Button>

          {isLogin && (
            <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              Demo accounts: <b>guest@demo.com</b> or <b>host@demo.com</b>, password <b>password123</b>
            </p>
          )}

          <p className="text-center text-sm text-muted-foreground">
            {isLogin ? "New here? " : "Already have an account? "}
            <Link href={`${isLogin ? "/register" : "/login"}${nextQs}`} className="font-semibold text-foreground underline">
              {isLogin ? "Create an account" : "Log in"}
            </Link>
          </p>
        </form>
      </div>
      <div className="relative hidden lg:block">
        <Image src={SIDE_IMAGE} alt="" fill sizes="50vw" className="object-cover" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <p className="absolute right-10 bottom-10 left-10 font-heading text-3xl font-semibold text-white">
          “The best trips start with the right place to come home to.”
        </p>
      </div>
    </div>
  );
}
