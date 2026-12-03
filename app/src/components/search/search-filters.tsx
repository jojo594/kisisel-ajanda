import Link from "next/link";
import { Search, X } from "lucide-react";
import { PRIORITY_LABELS, STATUS_LABELS, STATUS_ORDER, type CollectionSummary, type Priority } from "@/lib/types";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type SearchFilters = {
  q: string;
  koleksiyon: string;
  durum: string;
  oncelik: string;
  etiket: string;
  baslangic: string;
  bitis: string;
};

const selectClass =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

/**
 * Arama formu: düz GET formu → tüm filtreler URL'de (?q=…&durum=…).
 * İstemci JS'i gerekmez; sonuçlar paylaşılabilir, geri tuşu çalışır.
 */
export function SearchFiltersForm({
  filters,
  collections,
  tags,
  hasAnyFilter,
}: {
  filters: SearchFilters;
  collections: CollectionSummary[];
  tags: { tag_id: number; name: string }[];
  hasAnyFilter: boolean;
}) {
  return (
    // key: URL değişince form yeniden kurulsun (defaultValue'lar güncellensin)
    <form key={JSON.stringify(filters)} action="/ara" method="get" role="search" className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            type="search"
            defaultValue={filters.q}
            placeholder="Başlık, açıklama, etiket, alt adım veya özel alanlarda ara…"
            className="h-10 pl-9 text-base md:text-base"
            autoFocus={!filters.q}
            maxLength={200}
            aria-label="Arama metni"
          />
        </div>
        <Button type="submit" size="lg" className="h-10 px-4">
          Ara
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <div className="space-y-1.5">
          <Label htmlFor="f-koleksiyon">Koleksiyon</Label>
          <select id="f-koleksiyon" name="koleksiyon" defaultValue={filters.koleksiyon} className={selectClass}>
            <option value="">Tümü</option>
            {collections.map((c) => (
              <option key={c.collection_id} value={c.collection_id}>
                {c.name}
                {c.my_permission !== "owner" ? ` (${c.owner_name})` : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="f-durum">Durum</Label>
          <select id="f-durum" name="durum" defaultValue={filters.durum} className={selectClass}>
            <option value="">Tümü</option>
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="f-oncelik">Öncelik</Label>
          <select id="f-oncelik" name="oncelik" defaultValue={filters.oncelik} className={selectClass}>
            <option value="">Tümü</option>
            {(Object.keys(PRIORITY_LABELS) as Priority[]).map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="f-etiket">Etiket</Label>
          <select id="f-etiket" name="etiket" defaultValue={filters.etiket} className={selectClass}>
            <option value="">Tümü</option>
            {tags.map((t) => (
              <option key={t.tag_id} value={t.tag_id}>
                #{t.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="f-baslangic">Bitiş tarihi (başlangıç)</Label>
          <Input id="f-baslangic" name="baslangic" type="date" defaultValue={filters.baslangic} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="f-bitis">Bitiş tarihi (son)</Label>
          <Input id="f-bitis" name="bitis" type="date" defaultValue={filters.bitis} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="secondary" size="sm">
          Filtreleri uygula
        </Button>
        {hasAnyFilter && (
          <Link href="/ara" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            <X /> Filtreleri temizle
          </Link>
        )}
      </div>
    </form>
  );
}
