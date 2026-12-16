import Link from "next/link";
import { SearchX } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  type CollectionSummary,
  type ItemRow,
  type ItemStatus,
  type Priority,
} from "@/lib/types";
import { formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { addDays, dayStartIso, isValidDayKey, writableCollectionIds } from "@/components/dashboard/helpers";
import { ItemRowView } from "@/components/dashboard/item-row";
import { SearchFiltersForm, type SearchFilters } from "@/components/search/search-filters";

export const metadata = { title: "Ara · Kişisel Ajanda" };

type Tag = { tag_id: number; name: string };

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.replaceAll("\0", "").trim() ?? "";
}

function positiveInt(s: string): number | null {
  return /^\d{1,12}$/.test(s) && Number(s) > 0 ? Number(s) : null;
}

export default async function SearchPage({ searchParams }: PageProps<"/ara">) {
  const user = await requireUser();
  const sp = await searchParams;

  // URL parametrelerini doğrula; geçersiz değer = filtre yok
  const raw: SearchFilters = {
    q: first(sp.q).slice(0, 200),
    koleksiyon: first(sp.koleksiyon),
    durum: first(sp.durum),
    oncelik: first(sp.oncelik),
    etiket: first(sp.etiket),
    baslangic: first(sp.baslangic),
    bitis: first(sp.bitis),
  };
  const collectionId = positiveInt(raw.koleksiyon);
  const tagId = positiveInt(raw.etiket);
  const status = Object.hasOwn(STATUS_LABELS, raw.durum) ? (raw.durum as ItemStatus) : null;
  const priority = Object.hasOwn(PRIORITY_LABELS, raw.oncelik) ? (raw.oncelik as Priority) : null;
  const from = isValidDayKey(raw.baslangic) ? raw.baslangic : null;
  const to = isValidDayKey(raw.bitis) ? raw.bitis : null;

  const filters: SearchFilters = {
    q: raw.q,
    koleksiyon: collectionId ? String(collectionId) : "",
    durum: status ?? "",
    oncelik: priority ?? "",
    etiket: tagId ? String(tagId) : "",
    baslangic: from ?? "",
    bitis: to ?? "",
  };
  const hasAnyFilter = Object.values(filters).some(Boolean);

  const [collections, tags, results] = await Promise.all([
    query<CollectionSummary>("SELECT * FROM fn_collection_summary($1)", [user.user_id]),
    // Kullanıcının kendi etiketleri + görebildiği kayıtlarda kullanılan (paylaşılan) etiketler
    query<Tag>(
      // Aynı isimden bir tane (varsa kendi etiketi); fn_search_items isimle eşleştirir
      `SELECT DISTINCT ON (t.name) t.tag_id, t.name
         FROM tags t
        WHERE t.owner_id = $1
           OR EXISTS (SELECT 1
                        FROM item_tags it
                        JOIN items i ON i.item_id = it.item_id
                       WHERE it.tag_id = t.tag_id
                         AND fn_can_read($1, i.collection_id))
        ORDER BY t.name, (t.owner_id = $1) DESC, t.tag_id`,
      [user.user_id],
    ),
    // Arama tamamen veritabanında: fn_search_items (yetki kontrolü fonksiyonun içinde)
    query<ItemRow>(
      `SELECT * FROM fn_search_items(
          p_user_id       => $1,
          p_query         => $2,
          p_collection_id => $3,
          p_status        => $4,
          p_priority      => $5,
          p_tag_id        => $6,
          p_due_from      => $7::timestamptz,
          p_due_to        => $8::timestamptz)`,
      [
        user.user_id,
        filters.q || null,
        collectionId,
        status,
        priority,
        tagId,
        from ? dayStartIso(from) : null,
        to ? dayStartIso(addDays(to, 1)) : null, // bitiş günü dahil
      ],
    ),
  ]);

  const writable = writableCollectionIds(user, collections);

  // Etkin filtrelerin okunur özeti
  const chips: string[] = [];
  if (collectionId) chips.push(`Koleksiyon: ${collections.find((c) => c.collection_id === collectionId)?.name ?? "?"}`);
  if (status) chips.push(`Durum: ${STATUS_LABELS[status]}`);
  if (priority) chips.push(`Öncelik: ${PRIORITY_LABELS[priority]}`);
  if (tagId) chips.push(`Etiket: #${tags.find((t) => t.tag_id === tagId)?.name ?? "?"}`);
  if (from) chips.push(`${formatDate(from)} ve sonrası`);
  if (to) chips.push(`${formatDate(to)} ve öncesi`);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Ara</h1>
        <p className="text-sm text-muted-foreground">
          Görebildiğin tüm koleksiyonlarda başlık, açıklama, etiket, alt adım ve özel alan değerlerinde arar.
        </p>
      </header>

      <Card>
        <CardContent>
          <SearchFiltersForm filters={filters} collections={collections} tags={tags} hasAnyFilter={hasAnyFilter} />
        </CardContent>
      </Card>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="min-w-0 text-sm font-medium wrap-anywhere" aria-live="polite">
            {filters.q ? (
              <>
                “{filters.q}” için <span className="tabular-nums">{results.length}</span> sonuç
              </>
            ) : hasAnyFilter ? (
              <>
                <span className="tabular-nums">{results.length}</span> kayıt filtreyle eşleşti
              </>
            ) : (
              <>
                Tüm kayıtlar (<span className="tabular-nums">{results.length}</span>)
              </>
            )}
          </h2>
          {chips.map((c) => (
            <Badge key={c} variant="outline" className="font-normal">
              {c}
            </Badge>
          ))}
        </div>

        <Card className="py-0">
          {results.length === 0 ? (
            <EmptyState icon={SearchX} title="Sonuç bulunamadı">
              <p>Farklı bir kelime dene ya da filtreleri gevşet.</p>
              {hasAnyFilter && (
                <Link href="/ara" className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}>
                  Filtreleri temizle
                </Link>
              )}
            </EmptyState>
          ) : (
            <ul className="divide-y">
              {results.map((i) => (
                <ItemRowView
                  key={i.item_id}
                  item={i}
                  canWrite={writable.has(i.collection_id)}
                  query={filters.q}
                  showStatus
                  showMatched
                  showDescription
                />
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
