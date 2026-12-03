import { CalendarCheck } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-muted/40 p-6">
      <div className="flex items-center gap-2 text-lg font-semibold">
        <CalendarCheck className="size-6" />
        Kişisel Ajanda
      </div>
      {children}
    </main>
  );
}
