import Link from "next/link";
import type { ItemRow } from "@/lib/types";
import { cn } from "@/lib/utils";
import { addDays } from "@/components/dashboard/helpers";

export const WEEKDAYS_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const MAX_CHIPS = 3;

/**
 * Pazartesi ile başlayan ay ızgarası. Her gün hücresi en fazla 3 kayıt çipi gösterir,
 * fazlası "+N daha" (o günü seçer, alttaki listede hepsi görünür).
 */
export function MonthGrid({
  month,
  gridStart,
  weeks,
  byDay,
  todayKey,
  selectedKey,
}: {
  month: string; // "YYYY-MM"
  gridStart: string; // "YYYY-MM-DD" (pazartesi)
  weeks: number;
  byDay: Map<string, ItemRow[]>;
  todayKey: string;
  selectedKey: string;
}) {
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i));

  return (
    <div className="overflow-hidden rounded-xl ring-1 ring-foreground/10">
      <div className="grid grid-cols-7 border-b bg-muted/50 text-center text-xs font-medium text-muted-foreground">
        {WEEKDAYS_SHORT.map((d, i) => (
          <div key={d} className={cn("py-2", i >= 5 && "text-muted-foreground/70")}>
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 bg-card">
        {days.map((day, idx) => {
          const items = byDay.get(day) ?? [];
          const inMonth = day.startsWith(month);
          const isToday = day === todayKey;
          const isSelected = day === selectedKey;
          const dayHref = `/takvim?ay=${month}&gun=${day}`;
          return (
            <div
              key={day}
              className={cn(
                "flex min-h-28 flex-col gap-1 border-b border-r p-1.5 text-xs",
                idx % 7 === 6 && "border-r-0",
                idx >= days.length - 7 && "border-b-0",
                !inMonth && "bg-muted/30 text-muted-foreground",
                isSelected && "bg-primary/5 ring-2 ring-primary/40 ring-inset",
              )}
            >
              <Link
                href={dayHref}
                scroll={false}
                aria-label={`${day} gününü seç`}
                className={cn(
                  "flex size-6 items-center justify-center self-end rounded-full text-xs tabular-nums hover:bg-muted",
                  isToday && "bg-primary font-semibold text-primary-foreground hover:bg-primary/80",
                )}
              >
                {Number(day.slice(8))}
              </Link>
              {items.slice(0, MAX_CHIPS).map((it) => {
                const finished = it.status === "done" || it.status === "cancelled";
                return (
                  <Link
                    key={it.item_id}
                    href={`/kayitlar/${it.item_id}`}
                    title={`${it.title} · ${it.collection_name}`}
                    className={cn(
                      "truncate rounded px-1.5 py-0.5 font-medium transition-opacity hover:opacity-80",
                      finished && "line-through opacity-60",
                    )}
                    style={{
                      backgroundColor: `${it.collection_color}26`, // ~%15 opaklık
                      borderLeft: `3px solid ${it.collection_color}`,
                    }}
                  >
                    {it.title}
                  </Link>
                );
              })}
              {items.length > MAX_CHIPS && (
                <Link href={dayHref} scroll={false} className="px-1.5 text-muted-foreground hover:text-foreground">
                  +{items.length - MAX_CHIPS} daha
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
