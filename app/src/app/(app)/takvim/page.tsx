import Link from "next/link";
import { CalendarX, ChevronLeft, ChevronRight } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { MAX_YEAR, MIN_YEAR } from "@/lib/format";
import type { CollectionSummary, ItemRow } from "@/lib/types";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MonthGrid } from "@/components/calendar/month-grid";
import { EmptyState } from "@/components/dashboard/empty-state";
import {
  addDays,
  dayDiff,
  dayStartIso,
  istanbulDayKey,
  isValidDayKey,
  TZ,
  writableCollectionIds,
} from "@/components/dashboard/helpers";
import { ItemRowView } from "@/components/dashboard/item-row";

export const metadata = { title: "Takvim · Kişisel Ajanda" };

const MONTHS = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

export default async function CalendarPage({ searchParams }: PageProps<"/takvim">) {
  const user = await requireUser();
  const sp = await searchParams;

  const todayKey = istanbulDayKey(new Date());
  const ayParam = first(sp.ay);
  const validMonth =
    /^\d{4}-(0[1-9]|1[0-2])$/.test(ayParam) && +ayParam.slice(0, 4) >= MIN_YEAR && +ayParam.slice(0, 4) < MAX_YEAR;
  const month = validMonth ? ayParam : todayKey.slice(0, 7);
  const [year, monthNo] = month.split("-").map(Number);

  // Pazartesi ile başlayan ızgara
  const firstDay = `${month}-01`;
  const offset = (new Date(Date.UTC(year, monthNo - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthNo, 0)).getUTCDate();
  const gridStart = addDays(firstDay, -offset);
  const weeks = Math.ceil((offset + daysInMonth) / 7);
  const gridEnd = addDays(gridStart, weeks * 7); // hariç

  const gunParam = first(sp.gun);
  const selectedKey =
    isValidDayKey(gunParam) && dayDiff(gridStart, gunParam) >= 0 && dayDiff(gunParam, gridEnd) > 0
      ? gunParam
      : todayKey.startsWith(month)
        ? todayKey
        : firstDay;

  const [items, collections] = await Promise.all([
    // Görünen aralıktaki kayıtlar (İstanbul gün sınırları, TIMESTAMPTZ)
    query<ItemRow>(
      `SELECT * FROM fn_search_items(
          p_user_id  => $1,
          p_due_from => $2::timestamptz,
          p_due_to   => $3::timestamptz)`,
      [user.user_id, dayStartIso(gridStart), dayStartIso(gridEnd)],
    ),
    query<CollectionSummary>("SELECT * FROM fn_collection_summary($1)", [user.user_id]),
  ]);

  // Günlere grupla (İstanbul saatine göre), gün içinde saate göre sırala
  const byDay = new Map<string, ItemRow[]>();
  for (const it of [...items].sort((a, b) => +new Date(a.due_at!) - +new Date(b.due_at!))) {
    const key = istanbulDayKey(it.due_at!);
    const list = byDay.get(key);
    if (list) list.push(it);
    else byDay.set(key, [it]);
  }

  const writable = writableCollectionIds(user, collections);
  const selectedItems = byDay.get(selectedKey) ?? [];
  const inMonthCount = items.filter((i) => istanbulDayKey(i.due_at!).startsWith(month)).length;
  const selectedLabel = new Intl.DateTimeFormat("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  }).format(new Date(`${selectedKey}T12:00:00+03:00`));

  const legend = collections.filter((c) => items.some((i) => i.collection_id === c.collection_id));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {MONTHS[monthNo - 1]} {year}
          </h1>
          <p className="text-sm text-muted-foreground">Bu ay bitiş tarihi olan {inMonthCount} kayıt</p>
        </div>
        <nav className="flex items-center gap-1" aria-label="Ay gezintisi">
          <Link
            href={`/takvim?ay=${shiftMonth(month, -1)}`}
            className={buttonVariants({ variant: "outline", size: "icon" })}
            aria-label="Önceki ay"
          >
            <ChevronLeft />
          </Link>
          <Link href="/takvim" className={buttonVariants({ variant: "outline" })}>
            Bugün
          </Link>
          <Link
            href={`/takvim?ay=${shiftMonth(month, 1)}`}
            className={buttonVariants({ variant: "outline", size: "icon" })}
            aria-label="Sonraki ay"
          >
            <ChevronRight />
          </Link>
        </nav>
      </header>

      {legend.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {legend.map((c) => (
            <span key={c.collection_id} className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: c.color }} />
              {c.name}
            </span>
          ))}
        </div>
      )}

      <MonthGrid
        month={month}
        gridStart={gridStart}
        weeks={weeks}
        byDay={byDay}
        todayKey={todayKey}
        selectedKey={selectedKey}
      />

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="capitalize">{selectedLabel}</CardTitle>
          <CardDescription>
            {selectedKey === todayKey ? "Bugün" : "Seçili gün"} · {selectedItems.length} kayıt
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {selectedItems.length === 0 ? (
            <EmptyState icon={CalendarX} title="Bu gün için kayıt yok">
              Takvimde bir güne tıklayarak o günün kayıtlarını görebilirsin.
            </EmptyState>
          ) : (
            <ul className="divide-y">
              {selectedItems.map((i) => (
                <ItemRowView key={i.item_id} item={i} canWrite={writable.has(i.collection_id)} showStatus />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
