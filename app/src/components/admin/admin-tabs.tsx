"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollText, ShieldCheck, Users } from "lucide-react";

export type AdminTab = "kullanicilar" | "gunluk" | "roller";

/**
 * Sekme seçimi URL'de (?sekme=...) tutulur; böylece günlük filtreleri ve
 * sayfalama linkleri doğru sekmeye döner. İçerikler sunucuda hazırlanır.
 */
export function AdminTabs({
  tab,
  users,
  log,
  roles,
}: {
  tab: AdminTab;
  users: React.ReactNode;
  log: React.ReactNode;
  roles: React.ReactNode;
}) {
  const [active, setActive] = useState<string>(tab);

  function onChange(value: unknown) {
    const next = String(value);
    setActive(next);
    // Sunucuya gitmeden sadece adres çubuğunu güncelle (Next.js history entegrasyonu)
    const params = new URLSearchParams(window.location.search);
    params.set("sekme", next);
    window.history.replaceState(null, "", `?${params.toString()}`);
  }

  return (
    <Tabs value={active} onValueChange={onChange}>
      <TabsList className="max-w-full justify-start overflow-x-auto max-sm:[&_svg]:hidden">
        <TabsTrigger value="kullanicilar">
          <Users /> Kullanıcılar
        </TabsTrigger>
        <TabsTrigger value="gunluk">
          <ScrollText /> Aktivite günlüğü
        </TabsTrigger>
        <TabsTrigger value="roller">
          <ShieldCheck /> Roller ve yetkiler
        </TabsTrigger>
      </TabsList>
      <TabsContent value="kullanicilar" className="pt-2">
        {users}
      </TabsContent>
      <TabsContent value="gunluk" className="pt-2">
        {log}
      </TabsContent>
      <TabsContent value="roller" className="pt-2">
        {roles}
      </TabsContent>
    </Tabs>
  );
}
