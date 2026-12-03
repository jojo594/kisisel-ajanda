"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { ActionState } from "@/lib/types";

type Props = {
  mode: "login" | "register";
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
};

export function AuthForm({ mode, action }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const isLogin = mode === "login";

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">{isLogin ? "Giriş yap" : "Hesap oluştur"}</CardTitle>
        <CardDescription>
          {isLogin ? "Ajandana devam etmek için giriş yap." : "Kendi listelerini ve alanlarını oluşturmaya başla."}
        </CardDescription>
      </CardHeader>
      <form action={formAction}>
        <CardContent className="flex flex-col gap-4">
          {state?.error && (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}
          {!isLogin && (
            <div className="grid gap-2">
              <Label htmlFor="full_name">Ad soyad</Label>
              <Input id="full_name" name="full_name" required autoComplete="name" />
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="email">E-posta</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Şifre</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              minLength={isLogin ? undefined : 8}
              autoComplete={isLogin ? "current-password" : "new-password"}
            />
          </div>
          {!isLogin && (
            <div className="grid gap-2">
              <Label htmlFor="password2">Şifre (tekrar)</Label>
              <Input id="password2" name="password2" type="password" required minLength={8} autoComplete="new-password" />
            </div>
          )}
        </CardContent>
        <CardFooter className="mt-6 flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Bekleyin…" : isLogin ? "Giriş yap" : "Kayıt ol"}
          </Button>
          <p className="text-sm text-muted-foreground">
            {isLogin ? "Hesabın yok mu? " : "Zaten hesabın var mı? "}
            <Link href={isLogin ? "/kayit-ol" : "/giris"} className="text-foreground underline underline-offset-4">
              {isLogin ? "Kayıt ol" : "Giriş yap"}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
