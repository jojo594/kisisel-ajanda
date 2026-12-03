import { redirect } from "next/navigation";
import { loginAction } from "@/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AuthForm } from "../auth-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ sifre?: string }> }) {
  if (await getCurrentUser()) redirect("/");
  const { sifre } = await searchParams;
  return (
    <>
      {sifre === "degisti" && (
        <Alert className="w-full max-w-sm">
          <AlertDescription>Şifren değişti. Yeni şifrenle tekrar giriş yap.</AlertDescription>
        </Alert>
      )}
      <AuthForm mode="login" action={loginAction} />
      <p className="max-w-sm text-center text-xs text-muted-foreground">
        Demo: gorkem@ajanda.local · şifre Ajanda123!
      </p>
    </>
  );
}
