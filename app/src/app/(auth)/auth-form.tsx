"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { Eye, EyeOff, Mail, User } from "lucide-react";
import { settle } from "@/components/items/run-action";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { ActionState } from "@/lib/types";

const FIELD = "h-11 rounded-xl px-4 pr-11";
const FIELD_ICON = "pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground";

type Props = {
  mode: "login" | "register";
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
};

export function AuthForm({ mode, action }: Props) {
  const [state, formAction, pending] = useActionState(
    (prev: ActionState, fd: FormData) => settle(action(prev, fd)),
    undefined,
  );
  const [showPassword, setShowPassword] = useState(false);
  const isLogin = mode === "login";

  return (
    <Card className="w-full max-w-sm rounded-3xl ring-[1.5px] ring-foreground/30 [--card-spacing:--spacing(7)]">
      <CardHeader>
        <CardTitle className="text-3xl font-bold">{isLogin ? "Giriş yap" : "Hesap oluştur"}</CardTitle>
        <CardDescription>
          {isLogin ? "Ajandana devam etmek için giriş yap." : "Kendi listelerini ve alanlarını oluşturmaya başla."}
        </CardDescription>
      </CardHeader>
      <form
        action={formAction}
        onSubmit={(e) => {
          // action ile gönderilen formu React sıfırlar; hata olursa yazılanlar kalsın
          e.preventDefault();
          if (pending) return;
          const fd = new FormData(e.currentTarget);
          startTransition(() => formAction(fd));
        }}
      >
        <CardContent className="flex flex-col gap-4">
          {state?.error && (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}
          {!isLogin && (
            <div className="grid gap-2">
              <Label htmlFor="full_name">Ad soyad</Label>
              <div className="relative">
                <Input id="full_name" name="full_name" required maxLength={100} autoComplete="name" className={FIELD} />
                <User className={FIELD_ICON} aria-hidden />
              </div>
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="email">E-posta</Label>
            <div className="relative">
              <Input id="email" name="email" type="email" required maxLength={255} autoComplete="email" className={FIELD} />
              <Mail className={FIELD_ICON} aria-hidden />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Şifre</Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={isLogin ? undefined : 8}
                autoComplete={isLogin ? "current-password" : "new-password"}
                className={FIELD}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-2 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showPassword ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              </button>
            </div>
          </div>
          {!isLogin && (
            <div className="grid gap-2">
              <Label htmlFor="password2">Şifre (tekrar)</Label>
              <Input
                id="password2"
                name="password2"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                className={FIELD}
              />
            </div>
          )}
        </CardContent>
        <CardFooter className="mt-6 flex border-0 bg-transparent pb-(--card-spacing) flex-col gap-3">
          <Button type="submit" className="h-11 w-full rounded-xl bg-linear-to-r from-(--primary-fill) to-(--primary-fill-end) text-base font-semibold" disabled={pending}>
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
