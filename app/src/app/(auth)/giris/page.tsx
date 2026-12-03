import { redirect } from "next/navigation";
import { loginAction } from "@/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "../auth-form";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <>
      <AuthForm mode="login" action={loginAction} />
      <p className="max-w-sm text-center text-xs text-muted-foreground">
        Demo: gorkem@ajanda.local · şifre Ajanda123!
      </p>
    </>
  );
}
