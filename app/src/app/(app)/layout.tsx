import { requireUser } from "@/lib/auth";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { ThemeBackdrop } from "@/components/layout/theme-backdrop";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        İçeriğe geç
      </a>
      <ThemeBackdrop theme={user.theme} subtle />
      <AppSidebar user={user} />
      <main id="icerik" className="min-w-0 flex-1 overflow-y-auto wrap-break-word">
        <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
