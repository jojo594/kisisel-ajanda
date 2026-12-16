"use client";

import { useActionState } from "react";
import { changePasswordAction } from "@/actions/profile";
import { settle } from "@/components/items/run-action";
import type { ActionState } from "@/lib/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(
    (prev: ActionState, fd: FormData) => settle(changePasswordAction(prev, fd)),
    undefined,
  );

  return (
    <form action={formAction} className="grid gap-4">
      {state?.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-2">
        <Label htmlFor="current_password">Mevcut şifre</Label>
        <Input id="current_password" name="current_password" type="password" required autoComplete="current-password" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="new_password">Yeni şifre</Label>
        <Input id="new_password" name="new_password" type="password" required minLength={8} autoComplete="new-password" />
        <p className="text-xs text-muted-foreground">En az 8 karakter.</p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="new_password2">Yeni şifre (tekrar)</Label>
        <Input id="new_password2" name="new_password2" type="password" required minLength={8} autoComplete="new-password" />
      </div>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Değiştiriliyor…" : "Şifreyi değiştir"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Şifre değişince tüm cihazlardaki oturumlarınız kapatılır ve yeni şifrenizle tekrar giriş yaparsınız.
      </p>
    </form>
  );
}
