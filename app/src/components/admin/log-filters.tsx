"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ACTION_LABELS, TABLE_LABELS } from "./activity-format";

const ALL = "__all";

export function LogFilters({
  tablo,
  islem,
  kullanici,
  users,
}: {
  tablo: string | null;
  islem: string | null;
  kullanici: string | null;
  users: { user_id: number; full_name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const tableItems: Record<string, string> = { [ALL]: "Tüm tablolar", ...TABLE_LABELS };
  const actionItems: Record<string, string> = { [ALL]: "Tüm işlemler", ...ACTION_LABELS };
  const userItems: Record<string, string> = { [ALL]: "Tüm kullanıcılar" };
  for (const u of users) userItems[String(u.user_id)] = u.full_name;

  function apply(next: { tablo?: string | null; islem?: string | null; kullanici?: string | null }) {
    const merged = { tablo, islem, kullanici, ...next };
    const params = new URLSearchParams({ sekme: "gunluk" });
    for (const [k, v] of Object.entries(merged)) if (v && v !== ALL) params.set(k, v);
    startTransition(() => router.push(`${pathname}?${params.toString()}`, { scroll: false }));
  }

  const hasFilter = Boolean(tablo || islem || kullanici);

  return (
    <div className="flex flex-wrap items-center gap-2" data-pending={pending || undefined}>
      <Select items={tableItems} value={tablo ?? ALL} onValueChange={(v) => apply({ tablo: v as string | null })}>
        <SelectTrigger size="sm" className="w-44" aria-label="Tablo">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(tableItems).map(([v, l]) => (
            <SelectItem key={v} value={v}>
              {l}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select items={actionItems} value={islem ?? ALL} onValueChange={(v) => apply({ islem: v as string | null })}>
        <SelectTrigger size="sm" className="w-36" aria-label="İşlem">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(actionItems).map(([v, l]) => (
            <SelectItem key={v} value={v}>
              {l}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        items={userItems}
        value={kullanici ?? ALL}
        onValueChange={(v) => apply({ kullanici: v as string | null })}
      >
        <SelectTrigger size="sm" className="w-44" aria-label="Kullanıcı">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{userItems[ALL]}</SelectItem>
          {users.map((u) => (
            <SelectItem key={u.user_id} value={String(u.user_id)}>
              {u.full_name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hasFilter && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => startTransition(() => router.push(`${pathname}?sekme=gunluk`, { scroll: false }))}
        >
          <X /> Filtreleri temizle
        </Button>
      )}
      {pending && <span className="text-xs text-muted-foreground">Yükleniyor…</span>}
    </div>
  );
}
