"use client";

import { useState } from "react";
import { CalendarCheck, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

/**
 * Küçük ekranlarda (md altı) kenar çubuğunun yerine geçen üst bar + açılır menü.
 * İçerik sunucuda üretilen kenar çubuğunun aynısıdır (children); bir linke
 * tıklanınca menü kapanır.
 */
export function MobileNav({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-sidebar-border bg-sidebar px-3 backdrop-blur-xl md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger render={<Button variant="ghost" size="icon" aria-label="Menüyü aç" />}>
          <Menu className="size-5" />
        </SheetTrigger>
        <SheetContent side="left" className="w-72 gap-0 p-0" showCloseButton={false}>
          <SheetTitle className="sr-only">Gezinme menüsü</SheetTitle>
          <div
            className="flex h-full flex-col"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) setOpen(false);
            }}
          >
            {children}
          </div>
        </SheetContent>
      </Sheet>
      <div className="flex items-center gap-2 font-semibold">
        <CalendarCheck className="size-5 text-primary" />
        Kişisel Ajanda
      </div>
    </header>
  );
}
