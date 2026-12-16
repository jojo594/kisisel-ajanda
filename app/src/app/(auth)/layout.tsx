import { CalendarCheck } from "lucide-react";
import { getTheme } from "@/lib/auth";
import { ThemeBackdrop } from "@/components/layout/theme-backdrop";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <ThemeBackdrop theme={await getTheme()} />
      <div className="flex items-center gap-2 font-heading text-lg font-bold">
        <CalendarCheck className="size-6 text-primary" />
        Kişisel Ajanda
      </div>
      {children}
    </main>
  );
}
