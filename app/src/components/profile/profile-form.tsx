"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { updateProfileAction } from "@/actions/profile";
import type { ActionState } from "@/lib/types";
import { settle } from "@/components/items/run-action";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProfileForm({ fullName, email }: { fullName: string; email: string }) {
  const [name, setName] = useState(fullName);
  const [mail, setMail] = useState(email);
  // Kontrollü alanlar: hata durumunda kullanıcının yazdıkları kaybolmasın
  const [state, formAction, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const res = await settle(updateProfileAction(prev, fd));
    if (res?.ok) toast.success("Profil güncellendi");
    return res;
  }, undefined);

  return (
    <form action={formAction} className="grid gap-4">
      {state?.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-2">
        <Label htmlFor="full_name">Ad soyad</Label>
        <Input id="full_name" name="full_name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} autoComplete="name" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="email">E-posta</Label>
        <Input id="email" name="email" type="email" value={mail} onChange={(e) => setMail(e.target.value)} required maxLength={255} autoComplete="email" />
      </div>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Kaydediliyor…" : "Kaydet"}
        </Button>
      </div>
    </form>
  );
}
