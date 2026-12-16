import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Sayfa bulunamadı · Kişisel Ajanda" };

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">Sayfa bulunamadı</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        Aradığın sayfa yok, silinmiş ya da sana açık değil.
      </p>
      <Link href="/" className={buttonVariants()}>
        Panoya dön
      </Link>
    </div>
  );
}
