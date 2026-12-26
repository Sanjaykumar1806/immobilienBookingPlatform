"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import type { PropertyDetail } from "@/lib/types";

export function InquiryForm({ property }: { property: PropertyDetail }) {
  const { user } = useAuth();
  // null = not edited yet, so the field shows the signed-in account's details.
  const [nameInput, setName] = useState<string | null>(null);
  const [emailInput, setEmail] = useState<string | null>(null);
  const name = nameInput ?? user?.full_name ?? "";
  const email = emailInput ?? user?.email ?? "";
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(
    `Hello, I'm interested in "${property.title}" and would like to arrange a viewing. Please get in touch.`,
  );
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await api(`/api/properties/${property.id}/inquiries`, {
        method: "POST",
        body: { name, email, phone: phone || null, message },
      });
      setSent(true);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <CheckCircle2 className="size-10 text-primary" />
        <h3 className="text-lg font-semibold">Inquiry sent</h3>
        <p className="text-sm text-muted-foreground">
          {property.owner.full_name} will reply to {email}.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="inq-name">Name</Label>
        <Input id="inq-name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="inq-email">Email</Label>
        <Input id="inq-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="inq-phone">Phone (optional)</Label>
        <Input id="inq-phone" type="tel" maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="inq-message">Message</Label>
        <Textarea
          id="inq-message"
          required
          minLength={10}
          maxLength={4000}
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>
      <Button type="submit" size="lg" className="h-12 w-full rounded-xl text-base" disabled={sending}>
        {sending ? "Sending…" : "Contact owner"}
      </Button>
    </form>
  );
}
