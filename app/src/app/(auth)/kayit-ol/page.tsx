import { redirect } from "next/navigation";
import { registerAction } from "@/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "../auth-form";

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/");
  return <AuthForm mode="register" action={registerAction} />;
}
