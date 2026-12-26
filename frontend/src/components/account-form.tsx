"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { initials } from "@/lib/format";
import type { User } from "@/lib/types";

export function AccountForm() {
  return <RequireAuth>{(user) => <Inner user={user} />}</RequireAuth>;
}

function Inner({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const [name, setName] = useState(user.full_name);
  const [avatar, setAvatar] = useState(user.avatar_url ?? "");
  const [isHost, setIsHost] = useState(user.is_host);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUser({ full_name: name, avatar_url: avatar || null, is_host: isHost });
      toast.success("Profile saved");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-xl space-y-6 px-4 pt-24">
      <h1 className="font-heading text-4xl font-semibold tracking-tight">Account</h1>
      <div className="flex items-center gap-4">
        <Avatar className="size-16">
          {avatar && <AvatarImage src={avatar} alt="" />}
          <AvatarFallback className="text-lg">{initials(name || user.full_name)}</AvatarFallback>
        </Avatar>
        <div>
          <div className="font-semibold">{user.email}</div>
          <div className="text-sm text-muted-foreground">{user.is_host ? "Host & guest" : "Guest"}</div>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="name">Full name</Label>
        <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="avatar">Profile photo URL</Label>
        <Input id="avatar" type="url" placeholder="https://…" value={avatar} onChange={(e) => setAvatar(e.target.value)} />
      </div>
      <label className="flex items-center justify-between gap-4 rounded-xl border p-4">
        <span>
          <span className="block font-medium">Hosting</span>
          <span className="text-sm text-muted-foreground">List properties and accept reservations</span>
        </span>
        <Switch checked={isHost} onCheckedChange={setIsHost} />
      </label>
      <Button type="submit" size="lg" disabled={saving} className="px-6">
        {saving && <Loader2 className="animate-spin" />} Save
      </Button>
    </form>
  );
}
